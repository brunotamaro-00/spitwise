"""Reset diario de la demo pública, disparado por Vercel Cron (ver vercel.json).

main.py monta este router solo con DEMO_MODE: en producción la ruta no existe.
"""
import logging
import secrets
import sys
from pathlib import Path

from fastapi import APIRouter, Header, HTTPException

from app.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/demo", tags=["demo"])

_SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"


async def _run_seed() -> None:
    # Los seeds son scripts sueltos que se importan entre sí por nombre plano
    # (`from demo_common import ...`), por eso el directorio va al path.
    if str(_SCRIPTS) not in sys.path:
        sys.path.insert(0, str(_SCRIPTS))
    import seed_demo_money

    await seed_demo_money.main()


@router.get("/reset")
async def reset(authorization: str = Header(default="")) -> dict:
    """DESTRUCTIVO: borra los movimientos y re-siembra la demo."""
    s = get_settings()
    if not s.demo_mode:
        raise HTTPException(status_code=404)
    # Falla cerrado: sin CRON_SECRET no entra nadie. En bytes porque
    # compare_digest revienta con un str no ASCII.
    if not s.cron_secret or not secrets.compare_digest(
        authorization.encode(), f"Bearer {s.cron_secret}".encode()
    ):
        raise HTTPException(status_code=401, detail="No autorizado")
    try:
        await _run_seed()
    except (Exception, SystemExit):
        # El seed aborta con SystemExit antes del commit si algo no cierra:
        # queda en pie la demo anterior. Sin atraparlo voltearía el proceso.
        logger.exception("demo_reset_failed")
        raise HTTPException(status_code=500, detail="Falló el reset") from None
    return {"status": "ok"}
