from typing import Optional
from neo4j import AsyncSession

from app.schemas import PilotUpdate, PilotRank


RANK_THRESHOLDS = [
    (500, PilotRank.SENIOR_CAPTAIN),
    (200, PilotRank.CAPTAIN),
    (75,  PilotRank.FIRST_OFFICER),
    (25,  PilotRank.SECOND_OFFICER),
    (0,   PilotRank.STUDENT),
]


def compute_rank(total_hours: float) -> str:
    for threshold, rank in RANK_THRESHOLDS:
        if total_hours >= threshold:
            return rank
    return PilotRank.STUDENT


class PilotRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def find_by_id(self, pilot_id: str) -> Optional[dict]:
        result = await self.session.run(
            """
            MATCH (p:Pilot {id: $id})
            OPTIONAL MATCH (p)-[:MEMBER_OF]->(al:Airline)
            RETURN p, al
            """,
            id=pilot_id,
        )
        record = await result.single()
        if not record:
            return None
        pilot = dict(record["p"])
        if record["al"]:
            pilot["airline"] = dict(record["al"])
        return pilot

    async def find_by_user_id(self, user_id: str) -> Optional[dict]:
        result = await self.session.run(
            """
            MATCH (u:User {id: $user_id})-[:HAS_PROFILE]->(p:Pilot)
            OPTIONAL MATCH (p)-[:MEMBER_OF]->(al:Airline)
            RETURN p, al
            """,
            user_id=user_id,
        )
        record = await result.single()
        if not record:
            return None
        pilot = dict(record["p"])
        if record["al"]:
            pilot["airline"] = dict(record["al"])
        return pilot

    async def update(self, pilot_id: str, data: PilotUpdate) -> Optional[dict]:
        updates = {k: v for k, v in data.model_dump(exclude_none=True).items()}
        if not updates:
            return await self.find_by_id(pilot_id)
        set_clauses = ", ".join(f"p.{k} = ${k}" for k in updates)
        result = await self.session.run(
            f"MATCH (p:Pilot {{id: $id}}) SET {set_clauses} RETURN p",
            id=pilot_id,
            **updates,
        )
        record = await result.single()
        return dict(record["p"]) if record else None

    async def recalculate_rank(self, pilot_id: str) -> None:
        result = await self.session.run(
            "MATCH (p:Pilot {id: $id}) RETURN p.total_hours AS hours",
            id=pilot_id,
        )
        record = await result.single()
        if record:
            rank = compute_rank(record["hours"] or 0)
            await self.session.run(
                "MATCH (p:Pilot {id: $id}) SET p.rank = $rank",
                id=pilot_id,
                rank=rank,
            )

    async def find_by_airline(
        self, airline_id: str, skip: int = 0, limit: int = 50
    ) -> tuple[list[dict], int]:
        count_result = await self.session.run(
            "MATCH (p:Pilot)-[:MEMBER_OF]->(al:Airline {id: $id}) RETURN count(p) AS total",
            id=airline_id,
        )
        count_record = await count_result.single()
        total = count_record["total"] if count_record else 0

        result = await self.session.run(
            """
            MATCH (p:Pilot)-[:MEMBER_OF]->(al:Airline {id: $id})
            RETURN p, al
            ORDER BY p.total_flights DESC
            SKIP $skip LIMIT $limit
            """,
            id=airline_id,
            skip=skip,
            limit=limit,
        )
        pilots = []
        async for r in result:
            p = dict(r["p"])
            p["airline"] = dict(r["al"])
            pilots.append(p)
        return pilots, total

    async def join_airline(self, pilot_id: str, airline_id: str) -> bool:
        result = await self.session.run(
            """
            MATCH (p:Pilot {id: $pilot_id})
            MATCH (al:Airline {id: $airline_id})
            MERGE (p)-[:MEMBER_OF]->(al)
            RETURN p
            """,
            pilot_id=pilot_id,
            airline_id=airline_id,
        )
        record = await result.single()
        return record is not None

    async def leave_airline(self, pilot_id: str, airline_id: str) -> bool:
        result = await self.session.run(
            """
            MATCH (p:Pilot {id: $pilot_id})-[r:MEMBER_OF]->(al:Airline {id: $airline_id})
            DELETE r
            RETURN count(r) AS deleted
            """,
            pilot_id=pilot_id,
            airline_id=airline_id,
        )
        record = await result.single()
        return record["deleted"] > 0 if record else False
