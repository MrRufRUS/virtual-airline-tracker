from fastapi import APIRouter, Depends, Query
from neo4j import AsyncSession

from app.api.v1.dependencies import require_airline_admin, require_system_admin
from app.db.neo4j import db_session
from app.repositories.airline_repository import AirlineRepository
from app.repositories.pilot_repository import PilotRepository
from app.repositories.user_repository import UserRepository
from app.schemas import (
    AirlineCreate,
    AirlineOut,
    AirlineStatistics,
    AirlineUpdate,
    AssignAdminRequest,
    PaginatedPilots,
)
from app.services.airline_service import AirlineService

router = APIRouter(prefix="/airlines", tags=["airlines"])


def _service(session: AsyncSession = Depends(db_session)) -> AirlineService:
    return AirlineService(
        AirlineRepository(session),
        UserRepository(session),
        PilotRepository(session),
    )


# ── System admin endpoints ────────────────────────────────────


@router.post("", response_model=AirlineOut, status_code=201)
async def create_airline(
    data: AirlineCreate,
    _: dict = Depends(require_system_admin),
    svc: AirlineService = Depends(_service),
):
    return await svc.create(data)


@router.get("", response_model=list[AirlineOut])
async def list_airlines(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    _: dict = Depends(require_system_admin),
    svc: AirlineService = Depends(_service),
):
    return await svc.list_all(skip=skip, limit=limit)


@router.get("/{airline_id}", response_model=AirlineOut)
async def get_airline(
    airline_id: str,
    _: dict = Depends(require_system_admin),
    svc: AirlineService = Depends(_service),
):
    return await svc.get(airline_id)


@router.put("/{airline_id}", response_model=AirlineOut)
async def update_airline(
    airline_id: str,
    data: AirlineUpdate,
    _: dict = Depends(require_system_admin),
    svc: AirlineService = Depends(_service),
):
    return await svc.update(airline_id, data)


@router.delete("/{airline_id}", status_code=204)
async def delete_airline(
    airline_id: str,
    _: dict = Depends(require_system_admin),
    svc: AirlineService = Depends(_service),
):
    await svc.delete(airline_id)


@router.post("/{airline_id}/admins", status_code=201)
async def assign_admin(
    airline_id: str,
    data: AssignAdminRequest,
    _: dict = Depends(require_system_admin),
    svc: AirlineService = Depends(_service),
):
    return await svc.assign_admin(airline_id, data)


# ── Airline admin endpoints ───────────────────────────────────


@router.get("/{airline_id}/statistics", response_model=AirlineStatistics)
async def airline_statistics(
    airline_id: str,
    _: dict = Depends(require_airline_admin),
    svc: AirlineService = Depends(_service),
):
    return await svc.get_statistics(airline_id)


@router.get("/{airline_id}/pilots", response_model=PaginatedPilots)
async def airline_pilots(
    airline_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    _: dict = Depends(require_airline_admin),
    svc: AirlineService = Depends(_service),
):
    return await svc.get_pilots(airline_id, skip=skip, limit=limit)


@router.delete("/{airline_id}/pilots/{pilot_id}", status_code=204)
async def kick_pilot(
    airline_id: str,
    pilot_id: str,
    _: dict = Depends(require_airline_admin),
    svc: AirlineService = Depends(_service),
):
    await svc.kick_pilot(airline_id, pilot_id)
