"""
Integration tests for airlines endpoints.
Focuses on RBAC enforcement — no DB required for these.
"""
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.core.security import create_access_token

pytestmark = pytest.mark.asyncio

BASE = "/api/airlines"


def _auth_header(user_id: str, role: str) -> dict:
    token = create_access_token(user_id, role)
    return {"Authorization": f"Bearer {token}"}


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


class TestAirlinesRBAC:
    async def test_create_airline_requires_system_admin(self, client):
        # Pilot cannot create an airline
        headers = _auth_header("pilot-id", "pilot")
        resp = await client.post(
            BASE,
            json={"name": "Test Airline", "active": True},
            headers=headers,
        )
        assert resp.status_code == 403

    async def test_create_airline_airline_admin_forbidden(self, client):
        headers = _auth_header("admin-id", "airline_admin")
        resp = await client.post(
            BASE,
            json={"name": "Test Airline", "active": True},
            headers=headers,
        )
        assert resp.status_code == 403

    async def test_list_airlines_requires_auth(self, client):
        resp = await client.get(BASE)
        assert resp.status_code == 401

    async def test_list_airlines_pilot_forbidden(self, client):
        headers = _auth_header("pilot-id", "pilot")
        resp = await client.get(BASE, headers=headers)
        assert resp.status_code == 403

    async def test_delete_airline_requires_system_admin(self, client):
        headers = _auth_header("admin-id", "airline_admin")
        resp = await client.delete(f"{BASE}/some-id", headers=headers)
        assert resp.status_code == 403

    async def test_assign_admin_requires_system_admin(self, client):
        headers = _auth_header("admin-id", "airline_admin")
        resp = await client.post(
            f"{BASE}/some-id/admins",
            json={"user_email": "test@test.com", "position": "CEO"},
            headers=headers,
        )
        assert resp.status_code == 403
