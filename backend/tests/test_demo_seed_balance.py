"""La demo se ve parecida entrando como cualquiera de los dos.

Corre el seed nocturno completo sobre una base que arrastra lo que dejó el viaje
real: una parada que ya no está en Andiamo, con gastos de uno solo.
"""
import sys
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

import pytest
from sqlalchemy import select

from app.config import get_settings
from app.db.engine import async_session_factory, make_engine
from app.db.models import Base, Movement, Stop, User
from app.spend import user_share

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

ROUTE = [
    ("londres", "Londres", "GBP", 8), ("york", "York", "GBP", 2),
    ("edimburgo", "Edimburgo", "GBP", 3), ("amsterdam", "Ámsterdam", "EUR", 4),
    ("paris", "París", "EUR", 6), ("lisboa", "Lisboa", "EUR", 5), ("porto", "Porto", "EUR", 3),
    ("estrasburgo", "Estrasburgo", "EUR", 2), ("viena", "Viena", "EUR", 5),
    ("praga", "Praga", "CZK", 5),
]
START = date(2026, 8, 5)
TODAY = date(2026, 9, 9)  # en Viena, con Portugal ya terminado


def _payload() -> list[dict]:
    out, cursor = [], START
    for order, (slug, name, currency, nights) in enumerate(ROUTE):
        end = cursor + timedelta(days=nights)
        out.append({"slug": slug, "name": name, "order": order, "currencyCode": currency,
                    "arrivalDate": cursor.isoformat(), "departureDate": end.isoformat()})
        cursor = end
    return out


@pytest.fixture
async def seeded(tmp_path, monkeypatch):
    import seed_demo_money as seed

    url = f"sqlite+aiosqlite:///{tmp_path / 'demo.db'}"
    for key, value in {
        "DATABASE_URL": url, "ANDIAMO_URL": "http://andiamo.test", "DEMO_MODE": "true",
        "DEMO_TODAY": TODAY.isoformat(), "AUTH_USERS": "bruno:demo:,katia:demo:",
    }.items():
        monkeypatch.setenv(key, value)
    get_settings.cache_clear()

    async def fetch_stops(**_):
        return _payload()

    monkeypatch.setattr("app.andiamo.fetch_stops", fetch_stops)

    engine = make_engine(url)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    maker = async_session_factory(engine)
    async with maker() as s:
        s.add(User(username="bruno", password_hash="x"))
        await s.flush()
        s.add(Stop(slug="vieja", name="Vieja", order=5,
                   arrival_date=date(2026, 9, 4), departure_date=date(2026, 9, 12)))
        s.add(Movement(type="expense", amount=Decimal("90"), currency="EUR",
                       amount_usd=Decimal("97"), fx_rate=Decimal("1.08"), fx_source="manual",
                       paid_by=1, created_by=1, split="payer_only", stop_slug="vieja",
                       city_name="Vieja", status="confirmed"))
        await s.commit()

    await seed.main()
    async with maker() as s:
        yield s
    await engine.dispose()
    get_settings.cache_clear()


async def test_reset_drops_stops_that_left_the_itinerary(seeded):
    slugs = set((await seeded.execute(select(Stop.slug))).scalars())
    assert slugs == {row[0] for row in ROUTE}


async def test_portugal_belongs_to_both(seeded):
    users = (await seeded.execute(select(User))).scalars().all()
    for slug in ("lisboa", "porto"):
        movs = (await seeded.execute(
            select(Movement).where(Movement.stop_slug == slug)
        )).scalars().all()
        lodging = [m for m in movs if (m.description or "").startswith("Alojamiento")]
        assert [m.split for m in lodging] == ["shared"]
        for user in users:
            assert sum(user_share(m, user.id) for m in movs) > 50, (slug, user.username)
