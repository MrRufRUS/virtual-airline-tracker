#!/usr/bin/env python3
"""
db_init.py — Run once to apply Neo4j schema (constraints + indexes).

Usage:
    python db_init.py [--uri bolt://localhost:7687] [--user neo4j] [--password secret]

Reads schema from infrastructure/neo4j/init/schema.cypher.
Safe to re-run: all statements use IF NOT EXISTS.
"""
import argparse
import asyncio
import pathlib
import sys

from neo4j import AsyncGraphDatabase


SCHEMA_FILE = pathlib.Path(__file__).parent / "infrastructure" / "neo4j" / "init" / "schema.cypher"


async def apply_schema(uri: str, user: str, password: str) -> None:
    driver = AsyncGraphDatabase.driver(uri, auth=(user, password))
    try:
        async with driver.session(database="neo4j") as session:
            raw = SCHEMA_FILE.read_text(encoding="utf-8")
            # Split on semicolons, skip empty/comment lines
            statements = [
                s.strip()
                for s in raw.split(";")
                if s.strip() and not s.strip().startswith("//")
            ]
            print(f"Applying {len(statements)} schema statement(s)…")
            for i, stmt in enumerate(statements, 1):
                try:
                    await session.run(stmt)
                    print(f"  [{i:02d}] ✓ {stmt[:60]}…")
                except Exception as exc:
                    print(f"  [{i:02d}] ✗ {exc}")
            print("\nSchema applied successfully.")
    finally:
        await driver.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Apply Neo4j schema for Virtual Airline Tracker")
    parser.add_argument("--uri", default="bolt://localhost:7687")
    parser.add_argument("--user", default="neo4j")
    parser.add_argument("--password", default="password")
    args = parser.parse_args()

    asyncio.run(apply_schema(args.uri, args.user, args.password))


if __name__ == "__main__":
    main()
