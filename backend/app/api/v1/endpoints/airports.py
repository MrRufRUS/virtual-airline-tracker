from fastapi import APIRouter, Depends, Query
from neo4j import AsyncSession

from app.api.v1.dependencies import _extract_token_payload
from app.db.neo4j import db_session
from app.repositories.airport_repository import AirportRepository
from app.schemas import AirportShort

router = APIRouter(prefix="/airports", tags=["airports"])


def _repo(session: AsyncSession = Depends(db_session)) -> AirportRepository:
    return AirportRepository(session)


@router.get("/search", response_model=list[AirportShort])
async def search_airports(
    q: str = Query(min_length=2),
    limit: int = Query(10, ge=1, le=50),
    _: dict = Depends(_extract_token_payload),
    repo: AirportRepository = Depends(_repo),
):
    """Search airports by IATA, name, or city."""
    airports = await repo.search(q, limit=limit)
    return [
        AirportShort(
            id=str(a.get("id", "")),
            name=a.get("name", ""),
            city=a.get("city"),
            country=a.get("country"),
            iata=a.get("IATA", ""),
            latitude=float(a.get("latitude", 0)),
            longitude=float(a.get("longitude", 0)),
        )
        for a in airports
    ]


@router.get("/{iata}", response_model=AirportShort)
async def get_airport(
    iata: str,
    _: dict = Depends(_extract_token_payload),
    repo: AirportRepository = Depends(_repo),
):
    from app.core.exceptions import NotFoundError

    airport = await repo.find_by_iata(iata)
    if not airport:
        raise NotFoundError(f"Airport {iata} not found")
    return AirportShort(
        id=str(airport.get("id", "")),
        name=airport.get("name", ""),
        city=airport.get("city"),
        country=airport.get("country"),
        iata=airport.get("IATA", ""),
        latitude=float(airport.get("latitude", 0)),
        longitude=float(airport.get("longitude", 0)),
    )
