import { apiClient } from './client'
import type {
  Airline,
  AirlineStatistics,
  Airport,
  Flight,
  FlightComplete,
  FlightCreate,
  LoginRequest,
  MeResponse,
  PaginatedFlights,
  PaginatedPilots,
  PilotProfile,
  PilotStatistics,
  RegisterPilotRequest,
  TokenResponse,
} from '@/entities/types'

// ── Auth ──────────────────────────────────────────────────────

export const authApi = {
  registerPilot: (data: RegisterPilotRequest) =>
    apiClient.post<TokenResponse>('/auth/register/pilot', data).then((r) => r.data),

  login: (data: LoginRequest) =>
    apiClient.post<TokenResponse>('/auth/login', data).then((r) => r.data),

  refresh: (refresh_token: string) =>
    apiClient.post<TokenResponse>('/auth/refresh', { refresh_token }).then((r) => r.data),

  me: () => apiClient.get<MeResponse>('/auth/me').then((r) => r.data),
}

// ── Airlines ──────────────────────────────────────────────────

export const airlineApi = {
  list: (skip = 0, limit = 50) =>
    apiClient.get<Airline[]>('/airlines', { params: { skip, limit } }).then((r) => r.data),

  get: (id: string) => apiClient.get<Airline>(`/airlines/${id}`).then((r) => r.data),

  create: (data: Partial<Airline>) =>
    apiClient.post<Airline>('/airlines', data).then((r) => r.data),

  update: (id: string, data: Partial<Airline>) =>
    apiClient.put<Airline>(`/airlines/${id}`, data).then((r) => r.data),

  delete: (id: string) => apiClient.delete(`/airlines/${id}`),

  assignAdmin: (id: string, user_email: string, position: string) =>
    apiClient.post(`/airlines/${id}/admins`, { user_email, position }).then((r) => r.data),

  getStatistics: (id: string) =>
    apiClient.get<AirlineStatistics>(`/airlines/${id}/statistics`).then((r) => r.data),

  getPilots: (id: string, skip = 0, limit = 50) =>
    apiClient
      .get<PaginatedPilots>(`/airlines/${id}/pilots`, { params: { skip, limit } })
      .then((r) => r.data),

  kickPilot: (airlineId: string, pilotId: string) =>
    apiClient.delete(`/airlines/${airlineId}/pilots/${pilotId}`),
}

// ── Pilots ────────────────────────────────────────────────────

export const pilotApi = {
  me: () => apiClient.get<PilotProfile>('/pilots/me').then((r) => r.data),

  updateMe: (data: Partial<PilotProfile>) =>
    apiClient.put<PilotProfile>('/pilots/me', data).then((r) => r.data),

  myStatistics: () =>
    apiClient.get<PilotStatistics>('/pilots/me/statistics').then((r) => r.data),

  myFlights: (skip = 0, limit = 20, status?: string) =>
    apiClient
      .get<PaginatedFlights>('/pilots/me/flights', {
        params: { skip, limit, ...(status ? { status } : {}) },
      })
      .then((r) => r.data),
}

// ── Flights ───────────────────────────────────────────────────

export const flightApi = {
  create: (data: FlightCreate) =>
    apiClient.post<Flight>('/flights', data).then((r) => r.data),

  get: (id: string) => apiClient.get<Flight>(`/flights/${id}`).then((r) => r.data),

  list: (skip = 0, limit = 20, status?: string) =>
    apiClient
      .get<PaginatedFlights>('/flights', {
        params: { skip, limit, ...(status ? { status } : {}) },
      })
      .then((r) => r.data),

  complete: (id: string, data: FlightComplete) =>
    apiClient.post<Flight>(`/flights/${id}/complete`, data).then((r) => r.data),
}

// ── Airports ──────────────────────────────────────────────────

export const airportApi = {
  search: (q: string, limit = 10) =>
    apiClient.get<Airport[]>('/airports/search', { params: { q, limit } }).then((r) => r.data),

  get: (iata: string) =>
    apiClient.get<Airport>(`/airports/${iata}`).then((r) => r.data),
}
