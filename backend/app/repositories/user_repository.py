from datetime import datetime, timezone
from typing import Optional
import uuid

from neo4j import AsyncSession

from app.core.security import hash_password
from app.schemas import UserRole


class UserRepository:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def find_by_email(self, email: str) -> Optional[dict]:
        result = await self.session.run(
            "MATCH (u:User {email: $email}) RETURN u",
            email=email,
        )
        record = await result.single()
        return dict(record["u"]) if record else None

    async def find_by_id(self, user_id: str) -> Optional[dict]:
        result = await self.session.run(
            "MATCH (u:User {id: $id}) RETURN u",
            id=user_id,
        )
        record = await result.single()
        return dict(record["u"]) if record else None

    async def create_user_with_pilot(
        self,
        email: str,
        password: str,
        callsign: str,
        first_name: str,
        last_name: str,
        vatsim_id: Optional[str],
    ) -> dict:
        user_id = str(uuid.uuid4())
        pilot_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()

        result = await self.session.run(
            """
            CREATE (u:User {
                id: $user_id,
                email: $email,
                password_hash: $password_hash,
                role: $role,
                created_at: $now,
                last_login: null
            })
            CREATE (p:Pilot {
                id: $pilot_id,
                callsign: $callsign,
                first_name: $first_name,
                last_name: $last_name,
                vatsim_id: $vatsim_id,
                rank: $rank,
                total_hours: 0.0,
                total_flights: 0,
                join_date: $now
            })
            CREATE (u)-[:HAS_PROFILE]->(p)
            RETURN u, p
            """,
            user_id=user_id,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.PILOT,
            pilot_id=pilot_id,
            callsign=callsign,
            first_name=first_name,
            last_name=last_name,
            vatsim_id=vatsim_id,
            rank="Student",
            now=now,
        )
        record = await result.single()
        return {"user": dict(record["u"]), "pilot": dict(record["p"])}

    async def create_user_with_admin(
        self,
        email: str,
        password: str,
        position: str,
        airline_id: str,
    ) -> dict:
        user_id = str(uuid.uuid4())
        admin_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()

        result = await self.session.run(
            """
            MATCH (airline:Airline {id: $airline_id})
            CREATE (u:User {
                id: $user_id,
                email: $email,
                password_hash: $password_hash,
                role: $role,
                created_at: $now,
                last_login: null
            })
            CREATE (a:AirlineAdmin {
                id: $admin_id,
                position: $position,
                created_at: $now
            })
            CREATE (u)-[:HAS_PROFILE]->(a)
            CREATE (a)-[:MANAGES]->(airline)
            RETURN u, a
            """,
            user_id=user_id,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.AIRLINE_ADMIN,
            admin_id=admin_id,
            position=position,
            airline_id=airline_id,
            now=now,
        )
        record = await result.single()
        if not record:
            return None
        return {"user": dict(record["u"]), "admin": dict(record["a"])}

    async def update_last_login(self, user_id: str) -> None:
        now = datetime.now(timezone.utc).isoformat()
        await self.session.run(
            "MATCH (u:User {id: $id}) SET u.last_login = $now",
            id=user_id,
            now=now,
        )

    async def get_pilot_profile(self, user_id: str) -> Optional[dict]:
        result = await self.session.run(
            """
            MATCH (u:User {id: $id})-[:HAS_PROFILE]->(p:Pilot)
            OPTIONAL MATCH (p)-[:MEMBER_OF]->(al:Airline)
            RETURN p, al
            """,
            id=user_id,
        )
        record = await result.single()
        if not record:
            return None
        pilot = dict(record["p"])
        if record["al"]:
            pilot["airline"] = dict(record["al"])
        return pilot

    async def get_admin_profile(self, user_id: str) -> Optional[dict]:
        result = await self.session.run(
            """
            MATCH (u:User {id: $id})-[:HAS_PROFILE]->(a:AirlineAdmin)-[:MANAGES]->(al:Airline)
            RETURN a, al
            """,
            id=user_id,
        )
        record = await result.single()
        if not record:
            return None
        admin = dict(record["a"])
        admin["airline"] = dict(record["al"])
        return admin
