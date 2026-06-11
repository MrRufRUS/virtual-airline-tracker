from typing import Optional
import uuid
from datetime import datetime, timezone

from neo4j import AsyncSession

from app.schemas import AirlineCreate, AirlineUpdate


class AirlineRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def create(self, data: AirlineCreate) -> dict:
        airline_id = str(uuid.uuid4())
        result = await self.session.run(
            """
            CREATE (a:Airline {
                id: $id,
                name: $name,
                alias: $alias,
                IATA: $iata,
                country: $country,
                active: $active
            })
            RETURN a
            """,
            id=airline_id,
            name=data.name,
            alias=data.alias,
            iata=data.iata,
            country=data.country,
            active=data.active,
        )
        record = await result.single()
        if not record:
            return {}
        a = dict(record["a"])
        a["id"] = str(a.get("id", ""))  # force id to string
        return a

    async def find_by_id(self, airline_id: str) -> Optional[dict]:
        result = await self.session.run(
            "MATCH (a:Airline {id: $id}) RETURN a",
            id=airline_id,
        )
        record = await result.single()
        if not record:
            return None
        a = dict(record["a"])
        a["id"] = str(a.get("id", ""))  # force id to string
        return a

    async def find_all(self, skip: int = 0, limit: int = 50) -> list[dict]:
        result = await self.session.run(
            "MATCH (a:Airline) RETURN a ORDER BY a.name SKIP $skip LIMIT $limit",
            skip=skip,
            limit=limit,
        )
        items = []
        async for r in result:
            a = dict(r["a"])
            a["id"] = str(a.get("id", ""))  # force id to string
            items.append(a)
        return items

    async def update(self, airline_id: str, data: AirlineUpdate) -> Optional[dict]:
        updates = {k: v for k, v in data.model_dump(exclude_none=True).items()}
        if not updates:
            return await self.find_by_id(airline_id)

        set_clauses = ", ".join(f"a.{k} = ${k}" for k in updates)
        result = await self.session.run(
            f"MATCH (a:Airline {{id: $id}}) SET {set_clauses} RETURN a",
            id=airline_id,
            **updates,
        )
        record = await result.single()
        if not record:
            return None
        a = dict(record["a"])
        a["id"] = str(a.get("id", ""))  # force id to string
        return a

    async def delete(self, airline_id: str) -> bool:
        result = await self.session.run(
            "MATCH (a:Airline {id: $id}) DETACH DELETE a RETURN count(*) AS deleted",
            id=airline_id,
        )
        record = await result.single()
        return record["deleted"] > 0

    async def assign_admin(self, airline_id: str, user_id: str, position: str) -> Optional[dict]:
        admin_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        result = await self.session.run(
            """
            MATCH (u:User {id: $user_id})
            MATCH (al:Airline {id: $airline_id})
            CREATE (a:AirlineAdmin {id: $admin_id, position: $position, created_at: $now})
            CREATE (u)-[:HAS_PROFILE]->(a)
            CREATE (a)-[:MANAGES]->(al)
            SET u.role = 'airline_admin'
            RETURN a
            """,
            user_id=user_id,
            airline_id=airline_id,
            admin_id=admin_id,
            position=position,
            now=now,
        )
        record = await result.single()
        if not record:
            return None
        a = dict(record["a"])
        a["id"] = str(a.get("id", ""))  # force id to string
        return a

    async def get_statistics(self, airline_id: str) -> dict:
        result = await self.session.run(
            """
            MATCH (al:Airline {id: $id})
            OPTIONAL MATCH (p:Pilot)-[:MEMBER_OF]->(al)
            OPTIONAL MATCH (p)-[:OPERATED]->(f:Flight)-[:BELONGS_TO]->(al)
            WHERE f.status = 'completed'
            WITH al,
                 count(DISTINCT p) AS total_pilots,
                 count(DISTINCT f) AS total_flights,
                 coalesce(sum(f.flight_time_minutes), 0) AS total_minutes,
                 avg(f.landing_rate) AS avg_landing_rate,
                 avg(f.flight_time_minutes) AS avg_flight_time
            RETURN total_pilots, total_flights,
                   total_minutes / 60.0 AS total_hours,
                   avg_landing_rate, avg_flight_time
            """,
            id=airline_id,
        )
        record = await result.single()

        # Popular routes
        routes_result = await self.session.run(
            """
            MATCH (f:Flight)-[:BELONGS_TO]->(al:Airline {id: $id})
            WHERE f.status = 'completed'
            MATCH (f)-[:DEPARTED_FROM]->(dep:Airport)
            MATCH (f)-[:ARRIVED_AT]->(arr:Airport)
            WITH dep.IATA AS dep_iata, arr.IATA AS arr_iata, count(*) AS flights
            ORDER BY flights DESC
            LIMIT 5
            RETURN dep_iata, arr_iata, flights
            """,
            id=airline_id,
        )
        popular_routes = [
            {"departure": r["dep_iata"], "arrival": r["arr_iata"], "flights": r["flights"]}
            async for r in routes_result
        ]

        # Active pilots
        active_result = await self.session.run(
            """
            MATCH (p:Pilot)-[:MEMBER_OF]->(al:Airline {id: $id})
            RETURN p.callsign AS callsign,
                   p.total_flights AS total_flights,
                   p.total_hours AS total_hours,
                   p.rank AS rank
            ORDER BY p.total_flights DESC
            LIMIT 5
            """,
            id=airline_id,
        )
        active_pilots = [
            {
                "callsign": r["callsign"],
                "total_flights": r["total_flights"],
                "total_hours": r["total_hours"],
                "rank": r["rank"],
            }
            async for r in active_result
        ]

        if not record:
            return {
                "total_pilots": 0, "total_flights": 0, "total_hours": 0.0,
                "avg_landing_rate": None, "avg_flight_time_minutes": 0.0,
                "popular_routes": [], "active_pilots": [],
            }

        return {
            "total_pilots": record["total_pilots"],
            "total_flights": record["total_flights"],
            "total_hours": record["total_hours"] or 0.0,
            "avg_landing_rate": record["avg_landing_rate"],
            "avg_flight_time_minutes": record["avg_flight_time"] or 0.0,
            "popular_routes": popular_routes,
            "active_pilots": active_pilots,
        }