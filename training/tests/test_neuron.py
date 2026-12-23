"""The @neuron.machinelearning carousel numbers recompute exactly."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "neuron"))

from verify_carousels import checks  # noqa: E402


def test_every_carousel_number_matches():
    bad = [c for c in checks() if not c[3]]
    assert not bad, bad
    assert len(checks()) >= 19
