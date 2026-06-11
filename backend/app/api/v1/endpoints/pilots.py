from fastapi import APIRouter, Depends, Query
from neo4j import AsyncSession

from app.api.v1.dependencies import require_pilot, get_current_user
from app.db.neo4j import db_session
from app.repositories.airport_repository import AirportRepository
from app.repositories.flight_repository import FlightRepository
from app.repositories.pilot_repository import PilotRepository
from app.schemas import PaginatedFlights, PilotOut, PilotStatistics, PilotUpdate
from app.services.flight_service import FlightService

router = APIRouter(prefix="/pilots", tags=["pilots"])


def _flight_svc(session: AsyncSession = Depends(db_session)) -> FlightService:
    return FlightService(
        FlightRepository(session),
        AirportRepository(session),
        PilotRepository(session),
    )


def _pilot_repo(session: AsyncSession = Depends(db_session)) -> PilotRepository:
    return PilotRepository(session)


@router.get("/me", response_model=PilotOut)
async def get_my_profile(
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    repo: PilotRepository = Depends(_pilot_repo),
):
    from app.core.exceptions import NotFoundError

    pilot = await repo.find_by_user_id(user["id"])
    if not pilot:
        raise NotFoundError("Pilot profile not found")

    airline = pilot.get("airline")
    if airline:
        pilot["airline"] = {
            "id": airline.get("id", ""),
            "name": airline.get("name", ""),
            "iata": airline.get("IATA") or airline.get("iata"),
        }
    return PilotOut(**pilot)


@router.put("/me", response_model=PilotOut)
async def update_my_profile(
    data: PilotUpdate,
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    repo: PilotRepository = Depends(_pilot_repo),
):
    from app.core.exceptions import NotFoundError

    pilot = await repo.find_by_user_id(user["id"])
    if not pilot:
        raise NotFoundError("Pilot profile not found")

    updated = await repo.update(pilot["id"], data)
    return PilotOut(**updated)


@router.get("/me/statistics", response_model=PilotStatistics)
async def get_my_statistics(
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    svc: FlightService = Depends(_flight_svc),
):
    return await svc.get_pilot_statistics(user)


@router.get("/me/flights", response_model=PaginatedFlights)
async def get_my_flights(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    status: str | None = Query(None),
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    svc: FlightService = Depends(_flight_svc),
):
    return await svc.list_my_flights(user, skip=skip, limit=limit, status=status)
