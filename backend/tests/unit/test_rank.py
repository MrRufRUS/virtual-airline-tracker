import pytest
from app.repositories.pilot_repository import compute_rank
from app.schemas import PilotRank


@pytest.mark.parametrize("hours,expected", [
    (0,    PilotRank.STUDENT),
    (10,   PilotRank.STUDENT),
    (24,   PilotRank.STUDENT),
    (25,   PilotRank.SECOND_OFFICER),
    (50,   PilotRank.SECOND_OFFICER),
    (74,   PilotRank.SECOND_OFFICER),
    (75,   PilotRank.FIRST_OFFICER),
    (150,  PilotRank.FIRST_OFFICER),
    (199,  PilotRank.FIRST_OFFICER),
    (200,  PilotRank.CAPTAIN),
    (499,  PilotRank.CAPTAIN),
    (500,  PilotRank.SENIOR_CAPTAIN),
    (1000, PilotRank.SENIOR_CAPTAIN),
])
def test_compute_rank(hours, expected):
    assert compute_rank(hours) == expected
