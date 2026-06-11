from jose import JWTError

from app.core.exceptions import BadRequestError, ConflictError, UnauthorizedError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.repositories.airline_repository import AirlineRepository
from app.repositories.user_repository import UserRepository
from app.schemas import (
    LoginRequest,
    MeResponse,
    RefreshRequest,
    RegisterAdminRequest,
    RegisterPilotRequest,
    TokenResponse,
    UserOut,
    UserRole,
)


class AuthService:
    def __init__(self, user_repo: UserRepository, airline_repo: AirlineRepository):
        self.user_repo = user_repo
        self.airline_repo = airline_repo

    async def register_pilot(self, data: RegisterPilotRequest) -> TokenResponse:
        existing = await self.user_repo.find_by_email(data.email)
        if existing:
            raise ConflictError("Email already registered")

        result = await self.user_repo.create_user_with_pilot(
            email=data.email,
            password=data.password,
            callsign=data.callsign,
            first_name=data.first_name,
            last_name=data.last_name,
            vatsim_id=data.vatsim_id,
        )
        user = result["user"]
        return TokenResponse(
            access_token=create_access_token(user["id"], user["role"]),
            refresh_token=create_refresh_token(user["id"]),
        )

    async def register_admin(self, data: RegisterAdminRequest) -> TokenResponse:
        existing = await self.user_repo.find_by_email(data.email)
        if existing:
            raise ConflictError("Email already registered")

        airline = await self.airline_repo.find_by_id(data.airline_id)
        if not airline:
            raise BadRequestError("Airline not found")

        result = await self.user_repo.create_user_with_admin(
            email=data.email,
            password=data.password,
            position=data.position,
            airline_id=data.airline_id,
        )
        if not result:
            raise BadRequestError("Could not create admin profile")

        user = result["user"]
        return TokenResponse(
            access_token=create_access_token(user["id"], user["role"]),
            refresh_token=create_refresh_token(user["id"]),
        )

    async def login(self, data: LoginRequest) -> TokenResponse:
        user = await self.user_repo.find_by_email(data.email)
        if not user or not verify_password(data.password, user["password_hash"]):
            raise UnauthorizedError("Invalid credentials")

        await self.user_repo.update_last_login(user["id"])
        return TokenResponse(
            access_token=create_access_token(user["id"], user["role"]),
            refresh_token=create_refresh_token(user["id"]),
        )

    async def refresh(self, data: RefreshRequest) -> TokenResponse:
        try:
            payload = decode_token(data.refresh_token)
        except JWTError:
            raise UnauthorizedError("Invalid refresh token")

        if payload.get("type") != "refresh":
            raise UnauthorizedError("Not a refresh token")

        user_id = payload.get("sub")
        user = await self.user_repo.find_by_id(user_id)
        if not user:
            raise UnauthorizedError("User not found")

        return TokenResponse(
            access_token=create_access_token(user["id"], user["role"]),
            refresh_token=create_refresh_token(user["id"]),
        )

    async def me(self, user: dict) -> MeResponse:
        if user["role"] == UserRole.PILOT:
            profile = await self.user_repo.get_pilot_profile(user["id"])
        else:
            profile = await self.user_repo.get_admin_profile(user["id"])

        return MeResponse(
            user=UserOut(**user),
            profile=profile or {},
        )
