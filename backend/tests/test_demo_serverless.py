"""La demo pública corre en funciones serverless (Vercel), sin proceso persistente."""
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

import app.api.demo as demo
from app.config import Settings, get_settings


@pytest.fixture
async def demo_client(monkeypatch):
    monkeypatch.setenv("DEMO_MODE", "true")
    monkeypatch.setenv("CRON_SECRET", "s3cret")
    get_settings.cache_clear()
    runs: list[int] = []

    async def fake_seed():
        runs.append(1)

    monkeypatch.setattr(demo, "_run_seed", fake_seed)
    api = FastAPI()
    api.include_router(demo.router)
    async with AsyncClient(transport=ASGITransport(app=api), base_url="http://test") as client:
        client.runs = runs
        yield client


RESET = "/api/v1/demo/reset"


async def test_reset_requires_the_cron_secret(demo_client):
    assert (await demo_client.get(RESET)).status_code == 401
    bad = await demo_client.get(RESET, headers={"Authorization": "Bearer nope"})
    assert bad.status_code == 401
    assert demo_client.runs == []

    ok = await demo_client.get(RESET, headers={"Authorization": "Bearer s3cret"})
    assert ok.status_code == 200
    assert demo_client.runs == [1]


async def test_reset_fails_closed_without_a_secret(demo_client, monkeypatch):
    monkeypatch.setenv("CRON_SECRET", "")
    get_settings.cache_clear()
    r = await demo_client.get(RESET, headers={"Authorization": "Bearer "})
    assert r.status_code == 401
    assert demo_client.runs == []


async def test_reset_never_runs_outside_demo_mode(demo_client, monkeypatch):
    monkeypatch.setenv("DEMO_MODE", "false")
    get_settings.cache_clear()
    r = await demo_client.get(RESET, headers={"Authorization": "Bearer s3cret"})
    assert r.status_code == 404
    assert demo_client.runs == []


async def test_aborted_seed_is_a_500_and_not_a_dead_process(demo_client, monkeypatch):
    async def abort():
        raise SystemExit("sin itinerario")

    monkeypatch.setattr(demo, "_run_seed", abort)
    r = await demo_client.get(RESET, headers={"Authorization": "Bearer s3cret"})
    assert r.status_code == 500


def test_reset_route_is_not_mounted_in_production():
    # Por rutas y no por status: con el frontend buildeado, el fallback de la SPA
    # contesta 200 a cualquier path desconocido.
    from app.main import app

    assert RESET not in app.openapi()["paths"]


async def test_sync_hook_waits_for_the_sync_in_demo(app_client, monkeypatch):
    import app.api.integration as integration

    monkeypatch.setenv("TRIP_SHARED_API_KEY", "k")
    monkeypatch.setenv("DEMO_MODE", "true")
    get_settings.cache_clear()
    synced: list[int] = []

    async def fake_sync(session):
        synced.append(1)
        return {"status": "ok"}

    def no_background(**_):
        raise AssertionError("la demo no puede dejar trabajo para después de responder")

    monkeypatch.setattr(integration, "sync_stops", fake_sync)
    monkeypatch.setattr(integration, "force_sync_soon", no_background)
    monkeypatch.setattr(integration, "force_content_sync_soon", no_background)

    url, headers = "/api/v1/andiamo/sync-hook", {"X-Api-Key": "k"}
    r = await app_client.post(url, headers=headers, json={"event": "stops.changed"})
    assert r.json() == {"status": "ok", "event": "stops.changed"}
    r = await app_client.post(url, headers=headers, json={"event": "notes.changed"})
    assert r.json() == {"status": "ignored", "event": "notes.changed"}
    assert synced == [1]


@pytest.mark.parametrize(("raw", "expected"), [
    ("postgresql://u:p%40s@h.neon.tech/db?sslmode=require&channel_binding=require",
     "postgresql+asyncpg://u:p%40s@h.neon.tech/db?ssl=require"),
    ("postgresql://u:p@h:5432/db", "postgresql+asyncpg://u:p@h:5432/db"),
    ("sqlite+aiosqlite:///:memory:", "sqlite+aiosqlite:///:memory:"),
])
def test_database_url_is_usable_by_asyncpg(raw, expected):
    assert Settings(database_url=raw).database_url == expected
