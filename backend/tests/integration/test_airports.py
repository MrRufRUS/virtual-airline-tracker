"""
Integration tests for airports search endpoint.
"""
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.core.security import create_access_token

pytestmark = pytest.mark.asyncio

BASE = "/api/airports"


def _auth_header() -> dict:
    token = create_access_token("any-user", "pilot")
    return {"Authorization": f"Bearer {token}"}


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


class TestAirportsEndpoints:
    async def test_search_requires_auth(self, client):
        resp = await client.get(f"{BASE}/search", params={"q": "EDDF"})
        assert resp.status_code == 401

    async def test_search_too_short_query(self, client):
        headers = _auth_header()
        resp = await client.get(f"{BASE}/search", params={"q": "E"}, headers=headers)
        assert resp.status_code == 422  # validation error

    async def test_get_airport_requires_auth(self, client):
        resp = await client.get(f"{BASE}/EDDF")
        assert resp.status_code == 401
