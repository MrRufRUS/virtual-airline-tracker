from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.db.neo4j import close_driver, get_driver
from app.api.v1.endpoints import auth, airlines, airports, flights, pilots

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: verify Neo4j connection
    driver = get_driver()
    async with driver.session() as session:
        await session.run("RETURN 1")
    yield
    # Shutdown
    await close_driver()


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Virtual Airline Tracker API — MSFS / VATSIM / IVAO",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api"

app.include_router(auth.router,     prefix=API_PREFIX)
app.include_router(airlines.router, prefix=API_PREFIX)
app.include_router(airports.router, prefix=API_PREFIX)
app.include_router(flights.router,  prefix=API_PREFIX)
app.include_router(pilots.router,   prefix=API_PREFIX)


@app.get("/health", tags=["health"])
async def health():
    return JSONResponse({"status": "ok", "service": settings.app_name})
