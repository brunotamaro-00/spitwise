import json
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import WhatsAppSessionState


async def _get_state(session: AsyncSession, wa_id: str) -> WhatsAppSessionState | None:
    return (
        await session.execute(select(WhatsAppSessionState).where(WhatsAppSessionState.wa_id == wa_id))
    ).scalar_one_or_none()


def _pick_stop(stops, d: date):
    """Parada activa 'hoy': rango arrival<=d<departure, o la última arribada (gaps/tránsito)."""
    for s in stops:
        if s.arrival_date and s.departure_date and s.arrival_date <= d < s.departure_date:
            return s
    arrived = [s for s in stops if s.arrival_date and s.arrival_date <= d]
    if not arrived:
        return stops[0]
    return max(arrived, key=lambda s: s.arrival_date)


def _stop_in_range(stops, d: date):
    """Parada estricta: solo si d cae en [arrival, departure). Gaps y post-viaje => None."""
    for s in stops:
        if s.arrival_date and s.departure_date and s.arrival_date <= d < s.departure_date:
            return s
        # Sin departure_date: vigente desde arrival en adelante.
        if s.arrival_date and not s.departure_date and s.arrival_date <= d:
            return s
    return None


async def itinerary_stops(session: AsyncSession) -> list:
    """Paradas del itinerario en orden de llegada. Las mismas para los dos."""
    from app.db.models import Stop
    stops = (await session.execute(select(Stop).order_by(Stop.arrival_date))).scalars().all()
    if not stops:
        # Snapshot vacío (p.ej. el sync del startup corrió antes de que Andiamo
        # tuviera la key): intentar un sync inline; si falla, sigue sin ciudad.
        from app.andiamo import sync_stops
        from app.config import get_settings
        if get_settings().andiamo_url:
            await sync_stops(session)
            stops = (await session.execute(select(Stop).order_by(Stop.arrival_date))).scalars().all()
    return stops


async def stop_for_date(session: AsyncSession, d: date):
    """Stop 'activo' (leniente) para timezone / WhatsApp hoy. Ver place_for_date para imputación."""
    stops = await itinerary_stops(session)
    return _pick_stop(stops, d) if stops else None


async def place_for_date(session: AsyncSession, d: date):
    """Stop para imputar un gasto a una fecha (bot + API web). Estricto: fuera de rango => None."""
    stops = await itinerary_stops(session)
    return _stop_in_range(stops, d) if stops else None


async def stop_name_for_slug(session: AsyncSession, slug: str | None) -> str | None:
    """Nombre visible de una parada por slug (None => General)."""
    if not slug:
        return None
    from app.db.models import Stop

    row = (await session.execute(select(Stop).where(Stop.slug == slug))).scalar_one_or_none()
    return row.name if row else None


async def resolve_trip_timezone(session: AsyncSession) -> str | None:
    """Timezone de la parada activa por fecha (para today_in_tz). None => fallback default."""
    from datetime import time, timezone as _tz
    from zoneinfo import ZoneInfo

    from app.config import get_settings

    # Aproximación de "hoy" con la tz default para elegir la parada (el error de ±1h no cambia la parada).
    probe = datetime.now(_tz.utc).astimezone(ZoneInfo(get_settings().trip_default_timezone)).date()
    current = await stop_for_date(session, probe)
    return current.timezone if current else None


async def get_state_payload(session: AsyncSession, wa_id: str) -> dict:
    st = await _get_state(session, wa_id)
    return json.loads(st.payload_json or "{}") if st else {}


async def update_state_payload(session: AsyncSession, wa_id: str, **keys) -> None:
    """Mergea claves en el payload de sesión sin pisar las demás (qa_history, etc.)."""
    st = await _get_state(session, wa_id)
    if st is None:
        session.add(WhatsAppSessionState(wa_id=wa_id, owner=wa_id, payload_json=json.dumps(keys)))
    else:
        data = json.loads(st.payload_json or "{}")
        data.update(keys)
        st.payload_json = json.dumps(data)
    await session.commit()


def fresh_history(entries: list[dict], *, max_turns: int, ttl_minutes: int) -> list[dict]:
    """Turnos vigentes de un historial de chat. Vive acá (dueño del payload de
    sesión) y no en `qa.py`: los dos canales lo usan sobre SU key, y que el de
    viaje importara un privado del financiero era el único hilo entre ellos."""
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=ttl_minutes)
    fresh = []
    for e in entries:
        try:
            ts = datetime.fromisoformat(e.get("ts", ""))
        except ValueError:
            continue
        if ts >= cutoff and e.get("role") in ("user", "assistant") and e.get("content"):
            fresh.append(e)
    return fresh[-max_turns * 2:]
