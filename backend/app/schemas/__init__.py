from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


# ── Enums ─────────────────────────────────────────────────────


class UserRole(StrEnum):
    SYSTEM_ADMIN = "system_admin"
    AIRLINE_ADMIN = "airline_admin"
    PILOT = "pilot"


class FlightStatus(StrEnum):
    PLANNED = "planned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class PilotRank(StrEnum):
    STUDENT = "Student"
    SECOND_OFFICER = "Second Officer"
    FIRST_OFFICER = "First Officer"
    CAPTAIN = "Captain"
    SENIOR_CAPTAIN = "Senior Captain"


class Simulator(StrEnum):
    MSFS2020 = "MSFS2020"
    MSFS2024 = "MSFS2024"
    XP12 = "XP12"
    P3D = "P3D"
    FSX = "FSX"


class Network(StrEnum):
    VATSIM = "VATSIM"
    IVAO = "IVAO"
    POSCON = "POSCON"
    OFFLINE = "Offline"


# ── Auth ──────────────────────────────────────────────────────


class RegisterPilotRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    callsign: str = Field(min_length=2, max_length=10)
    first_name: str = Field(min_length=1, max_length=64)
    last_name: str = Field(min_length=1, max_length=64)
    vatsim_id: Optional[str] = None

    @field_validator("callsign")
    @classmethod
    def callsign_upper(cls, v: str) -> str:
        return v.upper()


class RegisterAdminRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    position: str = Field(min_length=2, max_length=128)
    airline_id: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


# ── User ──────────────────────────────────────────────────────


class UserOut(BaseModel):
    id: str
    email: str
    role: UserRole
    created_at: str
    last_login: Optional[str] = None


class MeResponse(BaseModel):
    user: UserOut
    profile: dict  # Pilot or AirlineAdmin


# ── Pilot ─────────────────────────────────────────────────────


class PilotOut(BaseModel):
    id: str
    callsign: str
    first_name: str
    last_name: str
    vatsim_id: Optional[str] = None
    rank: str
    total_hours: float
    total_flights: int
    join_date: str
    airline: Optional["AirlineShort"] = None


class PilotUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    vatsim_id: Optional[str] = None


class PilotStatistics(BaseModel):
    total_flights: int
    total_hours: float
    avg_flight_time_minutes: float
    avg_landing_rate: Optional[float] = None
    favorite_departure_airport: Optional[str] = None
    favorite_arrival_airport: Optional[str] = None


# ── Airline ───────────────────────────────────────────────────


class AirlineCreate(BaseModel):
    name: str = Field(min_length=2, max_length=128)
    alias: Optional[str] = None
    iata: Optional[str] = Field(default=None, max_length=3)
    country: Optional[str] = None
    active: bool = True


class AirlineUpdate(BaseModel):
    name: Optional[str] = None
    alias: Optional[str] = None
    iata: Optional[str] = None
    country: Optional[str] = None
    active: Optional[bool] = None


class AirlineOut(BaseModel):
    id: str
    name: str
    alias: Optional[str] = None
    iata: Optional[str] = None
    country: Optional[str] = None
    active: bool


class AirlineShort(BaseModel):
    id: str
    name: str
    iata: Optional[str] = None


class AssignAdminRequest(BaseModel):
    user_email: EmailStr
    position: str = Field(min_length=2, max_length=128)


class AirlineStatistics(BaseModel):
    total_pilots: int
    total_flights: int
    total_hours: float
    avg_landing_rate: Optional[float] = None
    avg_flight_time_minutes: float
    popular_routes: list[dict]
    active_pilots: list[dict]


# ── Airport ───────────────────────────────────────────────────


class AirportShort(BaseModel):
    id: str
    name: str
    city: Optional[str] = None
    country: Optional[str] = None
    iata: str
    latitude: float
    longitude: float


# ── Flight ────────────────────────────────────────────────────


class FlightCreate(BaseModel):
    flight_number: str = Field(min_length=2, max_length=10)
    departure_airport_iata: str = Field(min_length=3, max_length=4)
    arrival_airport_iata: str = Field(min_length=3, max_length=4)
    aircraft_type: str = Field(min_length=2, max_length=10)
    aircraft_registration: str = Field(min_length=2, max_length=10)
    simulator: Simulator
    network: Network
    departure_time_zulu: Optional[str] = None

    @field_validator("flight_number", "aircraft_registration")
    @classmethod
    def to_upper(cls, v: str) -> str:
        return v.upper()


class FlightComplete(BaseModel):
    arrival_time_zulu: str
    flight_time_minutes: int = Field(ge=1)
    distance_nm: Optional[float] = None
    fuel_used_kg: Optional[float] = None
    landing_rate: Optional[float] = None  # fpm


class FlightUpdate(BaseModel):
    flight_number: Optional[str] = None
    aircraft_type: Optional[str] = None
    aircraft_registration: Optional[str] = None
    simulator: Optional[Simulator] = None
    network: Optional[Network] = None


class FlightOut(BaseModel):
    id: str
    flight_number: str
    status: FlightStatus
    aircraft_type: str
    aircraft_registration: str
    departure_time_zulu: Optional[str] = None
    arrival_time_zulu: Optional[str] = None
    flight_time_minutes: Optional[int] = None
    distance_nm: Optional[float] = None
    fuel_used_kg: Optional[float] = None
    landing_rate: Optional[float] = None
    simulator: str
    network: str
    created_at: str
    departure_airport: Optional[AirportShort] = None
    arrival_airport: Optional[AirportShort] = None
    pilot_callsign: Optional[str] = None
    airline: Optional[AirlineShort] = None


# ── Pagination ────────────────────────────────────────────────


class PaginatedFlights(BaseModel):
    items: list[FlightOut]
    total: int
    skip: int
    limit: int


class PaginatedPilots(BaseModel):
    items: list[PilotOut]
    total: int
    skip: int
    limit: int
