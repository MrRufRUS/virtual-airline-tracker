import pytest
from pydantic import ValidationError
from app.schemas import (
    RegisterPilotRequest,
    FlightCreate,
    FlightComplete,
    AirlineCreate,
    Simulator,
    Network,
)


class TestRegisterPilotRequest:
    def test_callsign_uppercased(self):
        req = RegisterPilotRequest(
            email="test@test.com",
            password="password123",
            callsign="vat001",
            first_name="Test",
            last_name="Pilot",
        )
        assert req.callsign == "VAT001"

    def test_short_password_rejected(self):
        with pytest.raises(ValidationError):
            RegisterPilotRequest(
                email="test@test.com",
                password="short",
                callsign="VAT001",
                first_name="Test",
                last_name="Pilot",
            )

    def test_invalid_email_rejected(self):
        with pytest.raises(ValidationError):
            RegisterPilotRequest(
                email="not-an-email",
                password="validpassword",
                callsign="VAT001",
                first_name="Test",
                last_name="Pilot",
            )


class TestFlightCreate:
    def test_flight_number_uppercased(self):
        fc = FlightCreate(
            flight_number="va001",
            departure_airport_iata="EDDF",
            arrival_airport_iata="EGLL",
            aircraft_type="A320",
            aircraft_registration="d-aizb",
            simulator=Simulator.MSFS2020,
            network=Network.VATSIM,
        )
        assert fc.flight_number == "VA001"
        assert fc.aircraft_registration == "D-AIZB"

    def test_invalid_simulator_rejected(self):
        with pytest.raises(ValidationError):
            FlightCreate(
                flight_number="VA001",
                departure_airport_iata="EDDF",
                arrival_airport_iata="EGLL",
                aircraft_type="A320",
                aircraft_registration="D-AIZB",
                simulator="INVALID_SIM",
                network=Network.VATSIM,
            )


class TestFlightComplete:
    def test_negative_flight_time_rejected(self):
        with pytest.raises(ValidationError):
            FlightComplete(
                arrival_time_zulu="2024-01-01T12:00:00Z",
                flight_time_minutes=0,
            )

    def test_valid_completion(self):
        fc = FlightComplete(
            arrival_time_zulu="2024-01-01T12:00:00Z",
            flight_time_minutes=120,
            landing_rate=-180.5,
            distance_nm=450.0,
        )
        assert fc.flight_time_minutes == 120
        assert fc.landing_rate == -180.5


class TestAirlineCreate:
    def test_name_required(self):
        with pytest.raises(ValidationError):
            AirlineCreate(name="")

    def test_iata_max_length(self):
        with pytest.raises(ValidationError):
            AirlineCreate(name="Test Airline", iata="TOOLONG")

    def test_valid_airline(self):
        a = AirlineCreate(name="Virtual Airways", iata="VA", country="Germany")
        assert a.name == "Virtual Airways"
        assert a.active is True
