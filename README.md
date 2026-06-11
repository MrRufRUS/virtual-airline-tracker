# ✈️ Virtual Airline Tracker

A full-stack virtual airline management system for **Microsoft Flight Simulator**, **VATSIM**, and **IVAO**.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.13, FastAPI, Neo4j, JWT |
| Frontend | React 19, TypeScript, MUI, React-Leaflet |
| Graph DB | Neo4j 5.15 (Community) |
| Infra | Docker Compose |

---

## Quick Start

### 1. Prerequisites

- Docker + Docker Compose
- Node.js 22+ (for local frontend dev)
- Python 3.13+ (for local backend dev)

### 2. Clone & Configure

```bash
git clone https://github.com/your-org/virtual-airline-tracker
cd virtual-airline-tracker

cp backend/.env.example backend/.env
# Edit backend/.env — change JWT_SECRET_KEY!
```

### 3. Start All Services

```bash
docker-compose up -d
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000/api/docs |
| Neo4j Browser | http://localhost:7474 |

### 4. Apply Neo4j Schema

```bash
# After Neo4j is healthy:
python db_init.py
```

Or connect to Neo4j Browser and run `infrastructure/neo4j/init/schema.cypher` manually.

---

## Development

### Backend (local)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

uvicorn app.main:app --reload
```

### Frontend (local)

```bash
cd frontend
npm install
npm run dev
```

---

## Running Tests

```bash
cd backend

# Unit tests only (no DB needed)
pytest tests/unit/ -v

# All tests (requires running Neo4j)
pytest -v

# With coverage
pytest --cov=app --cov-report=html
```

---

## Architecture

```
virtual-airline-tracker/
├── backend/
│   ├── app/
│   │   ├── api/v1/
│   │   │   ├── endpoints/      # Router layer — thin HTTP handlers
│   │   │   └── dependencies.py # Auth + RBAC FastAPI deps
│   │   ├── core/
│   │   │   ├── config.py       # Pydantic Settings
│   │   │   ├── security.py     # JWT + bcrypt
│   │   │   └── exceptions.py   # HTTP exceptions
│   │   ├── db/neo4j.py         # Driver + session factory
│   │   ├── repositories/       # Neo4j Cypher queries
│   │   ├── schemas/            # Pydantic v2 DTOs
│   │   └── services/           # Business logic
│   └── tests/
│       ├── unit/               # Pure logic, no DB
│       └── integration/        # HTTP contract + RBAC
│
├── frontend/
│   └── src/
│       ├── api/                # Axios client + typed API fns
│       ├── app/                # Theme, QueryClient, global CSS
│       ├── entities/           # TypeScript types
│       ├── features/           # Pilot, flight, admin features
│       ├── pages/              # Route-level page components
│       ├── routes/             # BrowserRouter + auth guards
│       ├── shared/store/       # Zustand auth store
│       └── widgets/            # Layout, FlightRow, RouteMap
│
├── infrastructure/
│   └── neo4j/init/schema.cypher
├── docker-compose.yml
└── db_init.py
```

---

## Roles & Permissions

| Action | pilot | airline_admin | system_admin |
|--------|:-----:|:-------------:|:------------:|
| Register / Login | ✅ | ✅ | ✅ |
| View own profile | ✅ | ✅ | ✅ |
| Create / complete flights | ✅ | — | — |
| View own flight history | ✅ | — | — |
| View airline pilots | — | ✅ | ✅ |
| View airline statistics | — | ✅ | ✅ |
| Kick pilot from airline | — | ✅ | — |
| Create / edit airlines | — | — | ✅ |
| Assign airline admins | — | — | ✅ |
| Delete airlines | — | — | ✅ |

---

## API Reference

OpenAPI docs are auto-generated at **http://localhost:8000/api/docs**.

### Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register/pilot` | Register pilot |
| POST | `/api/auth/register/admin` | Register airline admin |
| POST | `/api/auth/login` | Login → tokens |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/me` | Current user + profile |

### Airlines (system_admin)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/airlines` | List all airlines |
| POST | `/api/airlines` | Create airline |
| GET | `/api/airlines/{id}` | Get airline |
| PUT | `/api/airlines/{id}` | Update airline |
| DELETE | `/api/airlines/{id}` | Delete airline |
| POST | `/api/airlines/{id}/admins` | Assign admin |
| GET | `/api/airlines/{id}/statistics` | Airline stats |
| GET | `/api/airlines/{id}/pilots` | List pilots |
| DELETE | `/api/airlines/{id}/pilots/{pid}` | Remove pilot |

### Flights (pilot)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/flights` | Create flight |
| GET | `/api/flights` | List my flights |
| GET | `/api/flights/{id}` | Get flight |
| PUT | `/api/flights/{id}` | Update flight |
| POST | `/api/flights/{id}/complete` | Complete flight |

### Pilots

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/pilots/me` | My profile |
| PUT | `/api/pilots/me` | Update profile |
| GET | `/api/pilots/me/statistics` | My stats |
| GET | `/api/pilots/me/flights` | My flights |

### Airports

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/airports/search?q=` | Search airports |
| GET | `/api/airports/{iata}` | Get by IATA |

---

## Neo4j Graph Model

```cypher
(User)-[:HAS_PROFILE]->(Pilot)-[:MEMBER_OF]->(Airline)
(User)-[:HAS_PROFILE]->(AirlineAdmin)-[:MANAGES]->(Airline)
(Pilot)-[:OPERATED]->(Flight)-[:BELONGS_TO]->(Airline)
(Flight)-[:DEPARTED_FROM]->(Airport)
(Flight)-[:ARRIVED_AT]->(Airport)
```

Existing `Airport` and `Airline` nodes from OpenFlights are used as read-only reference data.

---

## Pilot Ranks

| Rank | Total Hours |
|------|-------------|
| Student | 0–24h |
| Second Officer | 25–74h |
| First Officer | 75–199h |
| Captain | 200–499h |
| Senior Captain | 500h+ |

Rank is auto-recalculated when a flight is completed.

---

## Scaling Recommendations

### Short Term
- Add Redis caching for airport search results (change rarely)
- Add a read replica for Neo4j to separate analytics queries
- Use background tasks (FastAPI + asyncio) for rank recalculation

### Medium Term
- Split flight write path into an event-sourced model (PIREP events)
- Add WebSocket support for live flight status updates
- Implement NOTAM / METAR integration via AVWX API

### Long Term
- Shard airlines into separate graph tenants via Neo4j Fabric
- Move statistics aggregation to a scheduled job (Celery / APScheduler)
- Add VATSIM OAuth for single-sign-on
- Export PIREPs to ACARS format for 3rd-party VA software

---

## License

MIT
