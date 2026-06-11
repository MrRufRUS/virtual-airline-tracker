from fastapi import APIRouter, Depends
from neo4j import AsyncSession

from app.api.v1.dependencies import require_authenticated
from app.db.neo4j import db_session
from app.repositories.airline_repository import AirlineRepository
from app.repositories.user_repository import UserRepository
from app.schemas import (
    LoginRequest,
    MeResponse,
    RefreshRequest,
    RegisterAdminRequest,
    RegisterPilotRequest,
    TokenResponse,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def _service(session: AsyncSession = Depends(db_session)) -> AuthService:
    return AuthService(UserRepository(session), AirlineRepository(session))


@router.post("/register/pilot", response_model=TokenResponse, status_code=201)
async def register_pilot(
    data: RegisterPilotRequest,
    svc: AuthService = Depends(_service),
):
    """Register a new pilot account."""
    return await svc.register_pilot(data)


@router.post("/register/admin", response_model=TokenResponse, status_code=201)
async def register_admin(
    data: RegisterAdminRequest,
    svc: AuthService = Depends(_service),
):
    """Register a new airline admin account."""
    return await svc.register_admin(data)


@router.post("/login", response_model=TokenResponse)
async def login(
    data: LoginRequest,
    svc: AuthService = Depends(_service),
):
    """Login and receive JWT tokens."""
    return await svc.login(data)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(
    data: RefreshRequest,
    svc: AuthService = Depends(_service),
):
    """Refresh access token."""
    return await svc.refresh(data)


@router.get("/me", response_model=MeResponse)
async def me(
    user: dict = Depends(require_authenticated),
    svc: AuthService = Depends(_service),
):
    """Get current user info with profile."""
    return await svc.me(user)
