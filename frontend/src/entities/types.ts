// ── Enums ─────────────────────────────────────────────────────

export type UserRole = 'system_admin' | 'airline_admin' | 'pilot'

export type FlightStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled'

export type Simulator = 'MSFS2020' | 'MSFS2024' | 'XP12' | 'P3D' | 'FSX'

export type Network = 'VATSIM' | 'IVAO' | 'POSCON' | 'Offline'

export type PilotRank =
  | 'Student'
  | 'Second Officer'
  | 'First Officer'
  | 'Captain'
  | 'Senior Captain'

// ── Auth ──────────────────────────────────────────────────────

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterPilotRequest {
  email: string
  password: string
  callsign: string
  first_name: string
  last_name: string
  vatsim_id?: string
}

// ── User ──────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  role: UserRole
  created_at: string
  last_login?: string
}

export interface MeResponse {
  user: User
  profile: PilotProfile | AirlineAdminProfile
}

// ── Airline ───────────────────────────────────────────────────

export interface Airline {
  id: string
  name: string
  alias?: string
  iata?: string
  country?: string
  active: boolean
}

export interface AirlineShort {
  id: string
  name: string
  iata?: string
}

export interface AirlineStatistics {
  total_pilots: number
  total_flights: number
  total_hours: number
  avg_landing_rate?: number
  avg_flight_time_minutes: number
  popular_routes: PopularRoute[]
  active_pilots: ActivePilot[]
}

export interface PopularRoute {
  departure: string
  arrival: string
  flights: number
}

export interface ActivePilot {
  callsign: string
  total_flights: number
  total_hours: number
  rank: string
}

// ── Pilot ─────────────────────────────────────────────────────

export interface PilotProfile {
  id: string
  callsign: string
  first_name: string
  last_name: string
  vatsim_id?: string
  rank: PilotRank
  total_hours: number
  total_flights: number
  join_date: string
  airline?: AirlineShort
}

export interface AirlineAdminProfile {
  id: string
  position: string
  created_at: string
  airline?: Airline
}

export interface PilotStatistics {
  total_flights: number
  total_hours: number
  avg_flight_time_minutes: number
  avg_landing_rate?: number
  favorite_departure_airport?: string
  favorite_arrival_airport?: string
}

// ── Airport ───────────────────────────────────────────────────

export interface Airport {
  id: string
  name: string
  city?: string
  country?: string
  iata: string
  latitude: number
  longitude: number
}

// ── Flight ────────────────────────────────────────────────────

export interface Flight {
  id: string
  flight_number: string
  status: FlightStatus
  aircraft_type: string
  aircraft_registration: string
  departure_time_zulu?: string
  arrival_time_zulu?: string
  flight_time_minutes?: number
  distance_nm?: number
  fuel_used_kg?: number
  landing_rate?: number
  simulator: Simulator
  network: Network
  created_at: string
  departure_airport?: Airport
  arrival_airport?: Airport
  pilot_callsign?: string
  airline?: AirlineShort
}

export interface FlightCreate {
  flight_number: string
  departure_airport_iata: string
  arrival_airport_iata: string
  aircraft_type: string
  aircraft_registration: string
  simulator: Simulator
  network: Network
  departure_time_zulu?: string
}

export interface FlightComplete {
  arrival_time_zulu: string
  flight_time_minutes: number
  distance_nm?: number
  fuel_used_kg?: number
  landing_rate?: number
}

export interface PaginatedFlights {
  items: Flight[]
  total: number
  skip: number
  limit: number
}

export interface PaginatedPilots {
  items: PilotProfile[]
  total: number
  skip: number
  limit: number
}
