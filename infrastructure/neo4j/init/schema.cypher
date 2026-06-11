// =============================================================
// Virtual Airline Tracker — Neo4j Schema
// Run once after DB startup to create constraints and indexes
// =============================================================

// ── Constraints ───────────────────────────────────────────────

// User
CREATE CONSTRAINT user_id_unique IF NOT EXISTS
  FOR (u:User) REQUIRE u.id IS UNIQUE;

CREATE CONSTRAINT user_email_unique IF NOT EXISTS
  FOR (u:User) REQUIRE u.email IS UNIQUE;

// Pilot
CREATE CONSTRAINT pilot_id_unique IF NOT EXISTS
  FOR (p:Pilot) REQUIRE p.id IS UNIQUE;

CREATE CONSTRAINT pilot_callsign_unique IF NOT EXISTS
  FOR (p:Pilot) REQUIRE p.callsign IS UNIQUE;

// AirlineAdmin
CREATE CONSTRAINT airline_admin_id_unique IF NOT EXISTS
  FOR (a:AirlineAdmin) REQUIRE a.id IS UNIQUE;

// Flight
CREATE CONSTRAINT flight_id_unique IF NOT EXISTS
  FOR (f:Flight) REQUIRE f.id IS UNIQUE;

// Airport (existing)
CREATE CONSTRAINT airport_id_unique IF NOT EXISTS
  FOR (a:Airport) REQUIRE a.id IS UNIQUE;

// Airline (existing)
CREATE CONSTRAINT airline_id_unique IF NOT EXISTS
  FOR (a:Airline) REQUIRE a.id IS UNIQUE;

// ── Indexes ───────────────────────────────────────────────────

// User lookup
CREATE INDEX user_email_index IF NOT EXISTS FOR (u:User) ON (u.email);
CREATE INDEX user_role_index  IF NOT EXISTS FOR (u:User) ON (u.role);

// Pilot lookup
CREATE INDEX pilot_callsign_index   IF NOT EXISTS FOR (p:Pilot) ON (p.callsign);
CREATE INDEX pilot_vatsim_id_index  IF NOT EXISTS FOR (p:Pilot) ON (p.vatsim_id);
CREATE INDEX pilot_rank_index       IF NOT EXISTS FOR (p:Pilot) ON (p.rank);

// Flight lookup
CREATE INDEX flight_number_index     IF NOT EXISTS FOR (f:Flight) ON (f.flight_number);
CREATE INDEX flight_status_index     IF NOT EXISTS FOR (f:Flight) ON (f.status);
CREATE INDEX flight_departure_index  IF NOT EXISTS FOR (f:Flight) ON (f.departure_time_zulu);
CREATE INDEX flight_simulator_index  IF NOT EXISTS FOR (f:Flight) ON (f.simulator);
CREATE INDEX flight_network_index    IF NOT EXISTS FOR (f:Flight) ON (f.network);

// Airport lookup (existing nodes — add index if not present)
CREATE INDEX airport_iata_index    IF NOT EXISTS FOR (a:Airport) ON (a.IATA);
CREATE INDEX airport_country_index IF NOT EXISTS FOR (a:Airport) ON (a.country);

// Airline lookup (existing nodes)
CREATE INDEX airline_iata_index    IF NOT EXISTS FOR (a:Airline) ON (a.IATA);
CREATE INDEX airline_active_index  IF NOT EXISTS FOR (a:Airline) ON (a.active);
