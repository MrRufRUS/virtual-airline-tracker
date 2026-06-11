"""
Integration tests for auth endpoints.
Requires a running Neo4j instance (use docker-compose for CI).
Set TEST_NEO4J_URI env var to override connection.
"""
import os
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

from app.main import app

pytestmark = pytest.mark.asyncio

BASE = "/api/auth"

PILOT_PAYLOAD = {
    "email": "testpilot@vat.test",
    "password": "SecurePass123",
    "callsign": "VAT001",
    "first_name": "Test",
    "last_name": "Pilot",
}

needs_neo4j = pytest.mark.skipif(
    os.getenv("NEO4J_AVAILABLE", "false").lower() != "true",
    reason="Requires running Neo4j (set NEO4J_AVAILABLE=true)",
)


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac


class TestRegisterAndLogin:
    @needs_neo4j
    async def test_register_pilot_success(self, client):
        resp = await client.post(f"{BASE}/register/pilot", json=PILOT_PAYLOAD)
        assert resp.status_code in (201, 409)  # 409 if already registered

    @needs_neo4j
    async def test_login_invalid_credentials(self, client):
        resp = await client.post(
            f"{BASE}/login",
            json={"email": "nobody@vat.test", "password": "wrong"},
        )
        assert resp.status_code == 401

    async def test_me_without_token(self, client):
        resp = await client.get(f"{BASE}/me")
        assert resp.status_code == 401

    async def test_me_with_invalid_token(self, client):
        resp = await client.get(
            f"{BASE}/me",
            headers={"Authorization": "Bearer invalidtoken"},
        )
        assert resp.status_code == 401
