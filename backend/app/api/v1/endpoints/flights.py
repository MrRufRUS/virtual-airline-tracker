from fastapi import APIRouter, Depends, Query
from neo4j import AsyncSession

from app.api.v1.dependencies import require_pilot, require_authenticated, get_current_user
from app.db.neo4j import db_session
from app.repositories.airport_repository import AirportRepository
from app.repositories.flight_repository import FlightRepository
from app.repositories.pilot_repository import PilotRepository
from app.schemas import (
    FlightComplete,
    FlightCreate,
    FlightOut,
    FlightUpdate,
    PaginatedFlights,
    PilotStatistics,
)
from app.services.flight_service import FlightService

router = APIRouter(prefix="/flights", tags=["flights"])


def _service(session: AsyncSession = Depends(db_session)) -> FlightService:
    return FlightService(
        FlightRepository(session),
        AirportRepository(session),
        PilotRepository(session),
    )


@router.post("", response_model=FlightOut, status_code=201)
async def create_flight(
    data: FlightCreate,
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    svc: FlightService = Depends(_service),
):
    """Create a new planned flight."""
    return await svc.create_flight(data, user)


@router.get("", response_model=PaginatedFlights)
async def list_flights(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    status: str | None = Query(None),
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    svc: FlightService = Depends(_service),
):
    """List current pilot's flights."""
    return await svc.list_my_flights(user, skip=skip, limit=limit, status=status)


@router.get("/{flight_id}", response_model=FlightOut)
async def get_flight(
    flight_id: str,
    user: dict = Depends(require_authenticated),
    svc: FlightService = Depends(_service),
):
    """Get a single flight by ID."""
    return await svc.get_flight(flight_id)


@router.put("/{flight_id}", response_model=FlightOut)
async def update_flight(
    flight_id: str,
    data: FlightUpdate,
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    svc: FlightService = Depends(_service),
):
    """Update a non-completed flight."""
    return await svc.update_flight(flight_id, data, user)


@router.post("/{flight_id}/complete", response_model=FlightOut)
async def complete_flight(
    flight_id: str,
    data: FlightComplete,
    _: dict = Depends(require_pilot),
    user: dict = Depends(get_current_user),
    svc: FlightService = Depends(_service),
):
    """Mark a flight as completed."""
    return await svc.complete_flight(flight_id, data, user)
