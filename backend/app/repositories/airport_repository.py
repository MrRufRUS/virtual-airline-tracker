from typing import Optional
from neo4j import AsyncSession


class AirportRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def search(self, query: str, limit: int = 10) -> list[dict]:
        result = await self.session.run(
            """
            MATCH (a:Airport)
            WHERE toLower(a.IATA) CONTAINS toLower($q)
               OR toLower(a.name) CONTAINS toLower($q)
               OR toLower(a.city) CONTAINS toLower($q)
            RETURN a
            ORDER BY
              CASE WHEN toUpper(a.IATA) = toUpper($q) THEN 0 ELSE 1 END,
              a.name
            LIMIT $limit
            """,
            q=query,
            limit=limit,
        )
        return [dict(r["a"]) async for r in result]

    async def find_by_iata(self, iata: str) -> Optional[dict]:
        result = await self.session.run(
            "MATCH (a:Airport {IATA: $iata}) RETURN a",
            iata=iata.upper(),
        )
        record = await result.single()
        return dict(record["a"]) if record else None

    async def find_by_id(self, airport_id: str) -> Optional[dict]:
        result = await self.session.run(
            "MATCH (a:Airport {id: $id}) RETURN a",
            id=airport_id,
        )
        record = await result.single()
        return dict(record["a"]) if record else None
