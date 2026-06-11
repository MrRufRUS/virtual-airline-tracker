from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError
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


class FlightService:
    def __init__(
        self,
        flight_repo: FlightRepository,
        airport_repo: AirportRepository,
        pilot_repo: PilotRepository,
    ):
        self.flight_repo = flight_repo
        self.airport_repo = airport_repo
        self.pilot_repo = pilot_repo

    async def create_flight(self, data: FlightCreate, user: dict) -> FlightOut:
        pilot = await self.pilot_repo.find_by_user_id(user["id"])
        if not pilot:
            raise BadRequestError("Pilot profile not found")
        if not pilot.get("airline"):
            raise BadRequestError("You must be a member of an airline to create flights")

        dep, arr = await self.flight_repo.route_exists(
            data.departure_airport_iata, data.arrival_airport_iata
        )
        if not dep or not arr:
            raise BadRequestError(
                f"Route {data.departure_airport_iata} → {data.arrival_airport_iata} not found. "
                "Both airports must exist in the database."
            )

        flight = await self.flight_repo.create(
            data=data,
            pilot_id=pilot["id"],
            airline_id=pilot["airline"]["id"],
            dep_airport_id=dep["id"],
            arr_airport_id=arr["id"],
        )
        return FlightOut(**flight)

    async def get_flight(self, flight_id: str) -> FlightOut:
        flight = await self.flight_repo.find_by_id(flight_id)
        if not flight:
            raise NotFoundError("Flight not found")
        return FlightOut(**flight)

    async def list_my_flights(
        self,
        user: dict,
        skip: int,
        limit: int,
        status: str | None,
    ) -> PaginatedFlights:
        pilot = await self.pilot_repo.find_by_user_id(user["id"])
        if not pilot:
            raise BadRequestError("Pilot profile not found")

        flights, total = await self.flight_repo.find_by_pilot(
            pilot["id"], skip=skip, limit=limit, status=status
        )
        return PaginatedFlights(
            items=[FlightOut(**f) for f in flights],
            total=total,
            skip=skip,
            limit=limit,
        )

    async def update_flight(self, flight_id: str, data: FlightUpdate, user: dict) -> FlightOut:
        pilot = await self.pilot_repo.find_by_user_id(user["id"])
        if not pilot:
            raise BadRequestError("Pilot profile not found")

        flight = await self.flight_repo.update(flight_id, pilot["id"], data)
        if not flight:
            raise NotFoundError("Flight not found or already completed")
        return FlightOut(**flight)

    async def complete_flight(self, flight_id: str, data: FlightComplete, user: dict) -> FlightOut:
        pilot = await self.pilot_repo.find_by_user_id(user["id"])
        if not pilot:
            raise BadRequestError("Pilot profile not found")

        flight = await self.flight_repo.complete(flight_id, pilot["id"], data)
        if not flight:
            raise NotFoundError("Flight not found or cannot be completed")

        # Recalculate rank after completing flight
        await self.pilot_repo.recalculate_rank(pilot["id"])
        return FlightOut(**flight)

    async def get_pilot_statistics(self, user: dict) -> PilotStatistics:
        pilot = await self.pilot_repo.find_by_user_id(user["id"])
        if not pilot:
            raise BadRequestError("Pilot profile not found")

        stats = await self.flight_repo.get_pilot_statistics(pilot["id"])
        return PilotStatistics(**stats)
