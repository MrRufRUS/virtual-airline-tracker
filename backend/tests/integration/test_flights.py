"""
Integration tests for flights endpoints.
Verifies RBAC and basic contract; DB-dependent tests are skipped
gracefully when Neo4j is unavailable.
"""
import os
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.core.security import create_access_token

pytestmark = pytest.mark.asyncio

BASE = "/api/flights"

needs_neo4j = pytest.mark.skipif(
    os.getenv("NEO4J_AVAILABLE", "false").lower() != "true",
    reason="Requires running Neo4j (set NEO4J_AVAILABLE=true)",
)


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


class TestFlightsRBAC:
    async def test_create_flight_requires_auth(self, client):
        resp = await client.post(BASE, json={})
        assert resp.status_code == 401

    async def test_create_flight_admin_forbidden(self, client):
        headers = _auth_header("fake-admin-id", "airline_admin")
        resp = await client.post(
            BASE,
            json={
                "flight_number": "VA001",
                "departure_airport_iata": "EDDF",
                "arrival_airport_iata": "EGLL",
                "aircraft_type": "A320",
                "aircraft_registration": "D-TEST",
                "simulator": "MSFS2020",
                "network": "VATSIM",
            },
            headers=headers,
        )
        assert resp.status_code == 403

    async def test_list_flights_requires_pilot(self, client):
        headers = _auth_header("fake-admin-id", "system_admin")
        resp = await client.get(BASE, headers=headers)
        assert resp.status_code == 403

    @needs_neo4j
    async def test_get_flight_not_found(self, client):
        headers = _auth_header("fake-user-id", "pilot")
        resp = await client.get(f"{BASE}/nonexistent-id", headers=headers)
        assert resp.status_code == 404

    async def test_complete_requires_auth(self, client):
        resp = await client.post(f"{BASE}/some-id/complete", json={})
        assert resp.status_code == 401
