from typing import Optional
import uuid
from datetime import datetime, timezone

from neo4j import AsyncSession

from app.schemas import FlightCreate, FlightComplete, FlightUpdate, FlightStatus


class FlightRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def route_exists(self, dep_iata: str, arr_iata: str) -> tuple[Optional[dict], Optional[dict]]:
        """Returns (departure_airport, arrival_airport) or (None, None) if not found."""
        result = await self.session.run(
            """
            MATCH (dep:Airport {IATA: $dep_iata})
            MATCH (arr:Airport {IATA: $arr_iata})
            RETURN dep, arr
            """,
            dep_iata=dep_iata,
            arr_iata=arr_iata,
        )
        record = await result.single()
        if not record:
            return None, None
        return dict(record["dep"]), dict(record["arr"])

    async def create(
        self,
        data: FlightCreate,
        pilot_id: str,
        airline_id: str,
        dep_airport_id: str,
        arr_airport_id: str,
    ) -> dict:
        flight_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()

        result = await self.session.run(
            """
            MATCH (p:Pilot {id: $pilot_id})
            MATCH (al:Airline {id: $airline_id})
            MATCH (dep:Airport {id: $dep_id})
            MATCH (arr:Airport {id: $arr_id})
            CREATE (f:Flight {
                id: $flight_id,
                flight_number: $flight_number,
                status: $status,
                aircraft_type: $aircraft_type,
                aircraft_registration: $aircraft_registration,
                departure_time_zulu: $departure_time_zulu,
                arrival_time_zulu: null,
                flight_time_minutes: null,
                distance_nm: null,
                fuel_used_kg: null,
                landing_rate: null,
                simulator: $simulator,
                network: $network,
                created_at: $now
            })
            CREATE (p)-[:OPERATED]->(f)
            CREATE (f)-[:DEPARTED_FROM]->(dep)
            CREATE (f)-[:ARRIVED_AT]->(arr)
            CREATE (f)-[:BELONGS_TO]->(al)
            RETURN f,
                   dep.IATA AS dep_iata, dep.name AS dep_name,
                   dep.city AS dep_city, dep.country AS dep_country,
                   dep.latitude AS dep_lat, dep.longitude AS dep_lon,
                   arr.IATA AS arr_iata, arr.name AS arr_name,
                   arr.city AS arr_city, arr.country AS arr_country,
                   arr.latitude AS arr_lat, arr.longitude AS arr_lon,
                   p.callsign AS callsign,
                   al.name AS airline_name, al.IATA AS airline_iata
            """,
            flight_id=flight_id,
            pilot_id=pilot_id,
            airline_id=airline_id,
            dep_id=dep_airport_id,
            arr_id=arr_airport_id,
            flight_number=data.flight_number,
            status=FlightStatus.PLANNED,
            aircraft_type=data.aircraft_type,
            aircraft_registration=data.aircraft_registration,
            departure_time_zulu=data.departure_time_zulu,
            simulator=data.simulator,
            network=data.network,
            now=now,
        )
        record = await result.single()
        return self._map_flight_record(record)

    async def find_by_id(self, flight_id: str) -> Optional[dict]:
        result = await self.session.run(
            """
            MATCH (f:Flight {id: $id})
            MATCH (f)-[:DEPARTED_FROM]->(dep:Airport)
            MATCH (f)-[:ARRIVED_AT]->(arr:Airport)
            MATCH (p:Pilot)-[:OPERATED]->(f)
            MATCH (f)-[:BELONGS_TO]->(al:Airline)
            RETURN f,
                   dep.IATA AS dep_iata, dep.name AS dep_name,
                   dep.city AS dep_city, dep.country AS dep_country,
                   dep.latitude AS dep_lat, dep.longitude AS dep_lon, dep.id AS dep_id,
                   arr.IATA AS arr_iata, arr.name AS arr_name,
                   arr.city AS arr_city, arr.country AS arr_country,
                   arr.latitude AS arr_lat, arr.longitude AS arr_lon, arr.id AS arr_id,
                   p.callsign AS callsign,
                   al.name AS airline_name, al.IATA AS airline_iata, al.id AS airline_id
            """,
            id=flight_id,
        )
        record = await result.single()
        return self._map_flight_record(record) if record else None

    async def find_by_pilot(
        self,
        pilot_id: str,
        skip: int = 0,
        limit: int = 20,
        status: Optional[str] = None,
    ) -> tuple[list[dict], int]:
        status_filter = "AND f.status = $status" if status else ""
        count_result = await self.session.run(
            f"""
            MATCH (p:Pilot {{id: $pilot_id}})-[:OPERATED]->(f:Flight)
            WHERE true {status_filter}
            RETURN count(f) AS total
            """,
            pilot_id=pilot_id,
            **{"status": status} if status else {},
        )
        count_record = await count_result.single()
        total = count_record["total"] if count_record else 0

        result = await self.session.run(
            f"""
            MATCH (p:Pilot {{id: $pilot_id}})-[:OPERATED]->(f:Flight)
            WHERE true {status_filter}
            MATCH (f)-[:DEPARTED_FROM]->(dep:Airport)
            MATCH (f)-[:ARRIVED_AT]->(arr:Airport)
            MATCH (f)-[:BELONGS_TO]->(al:Airline)
            RETURN f,
                   dep.IATA AS dep_iata, dep.name AS dep_name,
                   dep.city AS dep_city, dep.country AS dep_country,
                   dep.latitude AS dep_lat, dep.longitude AS dep_lon, dep.id AS dep_id,
                   arr.IATA AS arr_iata, arr.name AS arr_name,
                   arr.city AS arr_city, arr.country AS arr_country,
                   arr.latitude AS arr_lat, arr.longitude AS arr_lon, arr.id AS arr_id,
                   p.callsign AS callsign,
                   al.name AS airline_name, al.IATA AS airline_iata, al.id AS airline_id
            ORDER BY f.created_at DESC
            SKIP $skip LIMIT $limit
            """,
            pilot_id=pilot_id,
            skip=skip,
            limit=limit,
            **{"status": status} if status else {},
        )
        flights = [self._map_flight_record(r) async for r in result]
        return flights, total

    async def complete(self, flight_id: str, pilot_id: str, data: FlightComplete) -> Optional[dict]:
        result = await self.session.run(
            """
            MATCH (p:Pilot {id: $pilot_id})-[:OPERATED]->(f:Flight {id: $flight_id})
            WHERE f.status = 'planned' OR f.status = 'in_progress'
            SET f.status = 'completed',
                f.arrival_time_zulu = $arrival_time,
                f.flight_time_minutes = $flight_time_minutes,
                f.distance_nm = $distance_nm,
                f.fuel_used_kg = $fuel_used_kg,
                f.landing_rate = $landing_rate
            SET p.total_flights = p.total_flights + 1,
                p.total_hours = p.total_hours + ($flight_time_minutes / 60.0)
            RETURN f, p
            """,
            flight_id=flight_id,
            pilot_id=pilot_id,
            arrival_time=data.arrival_time_zulu,
            flight_time_minutes=data.flight_time_minutes,
            distance_nm=data.distance_nm,
            fuel_used_kg=data.fuel_used_kg,
            landing_rate=data.landing_rate,
        )
        record = await result.single()
        if not record:
            return None
        return await self.find_by_id(flight_id)

    async def update(self, flight_id: str, pilot_id: str, data: FlightUpdate) -> Optional[dict]:
        updates = {k: v for k, v in data.model_dump(exclude_none=True).items()}
        if not updates:
            return await self.find_by_id(flight_id)
        set_clauses = ", ".join(f"f.{k} = ${k}" for k in updates)
        await self.session.run(
            f"""
            MATCH (p:Pilot {{id: $pilot_id}})-[:OPERATED]->(f:Flight {{id: $flight_id}})
            WHERE f.status <> 'completed'
            SET {set_clauses}
            """,
            flight_id=flight_id,
            pilot_id=pilot_id,
            **updates,
        )
        return await self.find_by_id(flight_id)

    async def get_pilot_statistics(self, pilot_id: str) -> dict:
        result = await self.session.run(
            """
            MATCH (p:Pilot {id: $pilot_id})-[:OPERATED]->(f:Flight)
            WHERE f.status = 'completed'
            WITH count(f) AS total_flights,
                 sum(f.flight_time_minutes) AS total_minutes,
                 avg(f.flight_time_minutes) AS avg_flight_time,
                 avg(f.landing_rate) AS avg_landing_rate
            RETURN total_flights, total_minutes, avg_flight_time, avg_landing_rate
            """,
            pilot_id=pilot_id,
        )
        stat = await result.single()

        fav_dep_result = await self.session.run(
            """
            MATCH (p:Pilot {id: $pilot_id})-[:OPERATED]->(f:Flight)-[:DEPARTED_FROM]->(a:Airport)
            WHERE f.status = 'completed'
            RETURN a.IATA AS iata, count(*) AS cnt
            ORDER BY cnt DESC LIMIT 1
            """,
            pilot_id=pilot_id,
        )
        fav_dep = await fav_dep_result.single()

        fav_arr_result = await self.session.run(
            """
            MATCH (p:Pilot {id: $pilot_id})-[:OPERATED]->(f:Flight)-[:ARRIVED_AT]->(a:Airport)
            WHERE f.status = 'completed'
            RETURN a.IATA AS iata, count(*) AS cnt
            ORDER BY cnt DESC LIMIT 1
            """,
            pilot_id=pilot_id,
        )
        fav_arr = await fav_arr_result.single()

        total_minutes = stat["total_minutes"] if stat and stat["total_minutes"] else 0
        return {
            "total_flights": stat["total_flights"] if stat else 0,
            "total_hours": total_minutes / 60.0,
            "avg_flight_time_minutes": stat["avg_flight_time"] if stat and stat["avg_flight_time"] else 0.0,
            "avg_landing_rate": stat["avg_landing_rate"] if stat else None,
            "favorite_departure_airport": fav_dep["iata"] if fav_dep else None,
            "favorite_arrival_airport": fav_arr["iata"] if fav_arr else None,
        }

    @staticmethod
    def _map_flight_record(record) -> dict:
        f = dict(record["f"])

        for field in ("departure_time_zulu", "arrival_time_zulu", "created_at"):
            value = f.get(field)
            if value is not None and hasattr(value, "to_native"):
                f[field] = value.to_native()

        f["departure_airport"] = {
            "id": str(record.get("dep_id")) if record.get("dep_id") is not None else "",
            "name": record["dep_name"],
            "city": record.get("dep_city"),
            "country": record.get("dep_country"),
            "iata": record["dep_iata"],
            "latitude": record["dep_lat"],
            "longitude": record["dep_lon"],
        }
        f["arrival_airport"] = {
            "id": str(record.get("arr_id")) if record.get("arr_id") is not None else "",
            "name": record["arr_name"],
            "city": record.get("arr_city"),
            "country": record.get("arr_country"),
            "iata": record["arr_iata"],
            "latitude": record["arr_lat"],
            "longitude": record["arr_lon"],
        }
        f["pilot_callsign"] = record.get("callsign")
        f["airline"] = {
            "id": record.get("airline_id", ""),
            "name": record["airline_name"],
            "iata": record.get("airline_iata"),
        }
        return f