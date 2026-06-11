from app.core.exceptions import NotFoundError, ConflictError
from app.repositories.airline_repository import AirlineRepository
from app.repositories.user_repository import UserRepository
from app.repositories.pilot_repository import PilotRepository
from app.schemas import (
    AirlineCreate,
    AirlineOut,
    AirlineStatistics,
    AirlineUpdate,
    AssignAdminRequest,
    PaginatedPilots,
    PilotOut,
)


class AirlineService:
    def __init__(
        self,
        airline_repo: AirlineRepository,
        user_repo: UserRepository,
        pilot_repo: PilotRepository,
    ):
        self.airline_repo = airline_repo
        self.user_repo = user_repo
        self.pilot_repo = pilot_repo

    async def create(self, data: AirlineCreate) -> AirlineOut:
        airline = await self.airline_repo.create(data)
        return AirlineOut(**self._normalize(airline))

    async def get(self, airline_id: str) -> AirlineOut:
        airline = await self.airline_repo.find_by_id(airline_id)
        if not airline:
            raise NotFoundError("Airline not found")
        return AirlineOut(**self._normalize(airline))

    async def list_all(self, skip: int = 0, limit: int = 50) -> list[AirlineOut]:
        airlines = await self.airline_repo.find_all(skip=skip, limit=limit)
        return [AirlineOut(**self._normalize(a)) for a in airlines]

    async def update(self, airline_id: str, data: AirlineUpdate) -> AirlineOut:
        airline = await self.airline_repo.update(airline_id, data)
        if not airline:
            raise NotFoundError("Airline not found")
        return AirlineOut(**self._normalize(airline))

    async def delete(self, airline_id: str) -> None:
        deleted = await self.airline_repo.delete(airline_id)
        if not deleted:
            raise NotFoundError("Airline not found")

    async def assign_admin(self, airline_id: str, data: AssignAdminRequest) -> dict:
        airline = await self.airline_repo.find_by_id(airline_id)
        if not airline:
            raise NotFoundError("Airline not found")

        user = await self.user_repo.find_by_email(data.user_email)
        if not user:
            raise NotFoundError("User not found")

        admin = await self.airline_repo.assign_admin(airline_id, user["id"], data.position)
        if not admin:
            raise ConflictError("Could not assign admin")
        return admin

    async def get_statistics(self, airline_id: str) -> AirlineStatistics:
        airline = await self.airline_repo.find_by_id(airline_id)
        if not airline:
            raise NotFoundError("Airline not found")
        stats = await self.airline_repo.get_statistics(airline_id)
        return AirlineStatistics(**stats)

    async def get_pilots(
        self, airline_id: str, skip: int = 0, limit: int = 50
    ) -> PaginatedPilots:
        airline = await self.airline_repo.find_by_id(airline_id)
        if not airline:
            raise NotFoundError("Airline not found")
        pilots, total = await self.pilot_repo.find_by_airline(airline_id, skip=skip, limit=limit)
        return PaginatedPilots(
            items=[PilotOut(**self._normalize_pilot(p)) for p in pilots],
            total=total,
            skip=skip,
            limit=limit,
        )

    async def kick_pilot(self, airline_id: str, pilot_id: str) -> None:
        removed = await self.pilot_repo.leave_airline(pilot_id, airline_id)
        if not removed:
            raise NotFoundError("Pilot not found in this airline")

    @staticmethod
    def _normalize(airline: dict) -> dict:
        """Normalize Neo4j property names to schema field names."""
        return {
            "id": airline.get("id"),
            "name": airline.get("name"),
            "alias": airline.get("alias"),
            "iata": airline.get("IATA") or airline.get("iata"),
            "country": airline.get("country"),
            "active": airline.get("active", True),
        }

    @staticmethod
    def _normalize_pilot(pilot: dict) -> dict:
        airline = pilot.get("airline")
        if airline:
            pilot["airline"] = {
                "id": airline.get("id", ""),
                "name": airline.get("name", ""),
                "iata": airline.get("IATA") or airline.get("iata"),
            }
        return pilot
