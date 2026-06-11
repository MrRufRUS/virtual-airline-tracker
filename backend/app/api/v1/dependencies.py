from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from neo4j import AsyncSession

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_token
from app.db.neo4j import db_session
from app.repositories.user_repository import UserRepository
from app.schemas import UserRole

bearer_scheme = HTTPBearer(auto_error=False)


# ── Token-only fast check (no DB) ─────────────────────────────

def _extract_token_payload(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    """Decode token without hitting the DB. Used for role guards."""
    if not credentials:
        raise UnauthorizedError("Missing bearer token")
    try:
        payload = decode_token(credentials.credentials)
    except JWTError:
        raise UnauthorizedError("Invalid or expired token")
    if payload.get("type") != "access":
        raise UnauthorizedError("Not an access token")
    return payload


def require_roles_fast(*roles: UserRole):
    """RBAC guard based purely on JWT claims — no DB round-trip."""
    def _check(payload: dict = Depends(_extract_token_payload)) -> dict:
        if payload.get("role") not in roles:
            raise ForbiddenError(f"Required role(s): {', '.join(roles)}")
        return payload
    return _check


# ── Full DB-backed current user ────────────────────────────────

async def get_current_user(
    payload: dict = Depends(_extract_token_payload),
    session: AsyncSession = Depends(db_session),
) -> dict:
    user_id: str = payload.get("sub")
    if not user_id:
        raise UnauthorizedError("Invalid token payload")

    repo = UserRepository(session)
    user = await repo.find_by_id(user_id)
    if not user:
        raise UnauthorizedError("User not found")
    return user


def require_roles(*roles: UserRole):
    """RBAC guard that also loads the full user from DB."""
    async def _check(user: dict = Depends(get_current_user)) -> dict:
        if user["role"] not in roles:
            raise ForbiddenError(f"Required role(s): {', '.join(roles)}")
        return user
    return _check


require_system_admin  = require_roles_fast(UserRole.SYSTEM_ADMIN)
require_airline_admin = require_roles_fast(UserRole.AIRLINE_ADMIN)
require_pilot         = require_roles_fast(UserRole.PILOT)
require_any_admin     = require_roles_fast(UserRole.SYSTEM_ADMIN, UserRole.AIRLINE_ADMIN)
require_authenticated = get_current_user
