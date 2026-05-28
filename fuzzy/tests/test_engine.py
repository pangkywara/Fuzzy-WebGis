import pytest
import pandas as pd
from fuzzy.engine import build_fuzzy_system, compute_priority, score_to_label, run_batch


@pytest.fixture(scope="module")
def sim():
    return build_fuzzy_system()


def test_build_returns_simulation(sim):
    import skfuzzy.control as ctrl
    assert isinstance(sim, ctrl.ControlSystemSimulation)


def test_extreme_poverty_high_priority(sim):
    score = compute_priority(sim, 500000, 8, 1, 1)
    assert score >= 70, f"Expected >= 70 for extreme poverty, got {score:.2f}"


def test_wealthy_low_priority(sim):
    score = compute_priority(sim, 4500000, 1, 9, 9)
    assert score <= 30, f"Expected <= 30 for wealthy profile, got {score:.2f}"


def test_score_in_valid_range(sim):
    for penghasilan, tang, rumah, aset in [
        (600000, 7, 2, 1),
        (2500000, 3, 6, 5),
        (4000000, 1, 9, 8),
    ]:
        score = compute_priority(sim, penghasilan, tang, rumah, aset)
        assert 0 <= score <= 100, f"Score {score:.2f} out of range"


def test_clamping_out_of_range(sim):
    # Values beyond the universe should clamp, not return 0
    score_high_income = compute_priority(sim, 10_000_000, 3, 5, 5)
    assert score_high_income > 0, "Out-of-range penghasilan should clamp, not return 0"
    score_many_deps = compute_priority(sim, 500_000, 100, 2, 1)
    assert score_many_deps >= 70, "Out-of-range tanggungan should clamp to max (banyak)"


def test_score_to_label_boundaries():
    assert score_to_label(85) == "SANGAT TINGGI"
    assert score_to_label(70) == "TINGGI"
    assert score_to_label(55) == "SEDANG"
    assert score_to_label(35) == "RENDAH"
    assert score_to_label(10) == "TIDAK PRIORITAS"


def test_run_batch_adds_columns(sim):
    df = pd.DataFrame({
        'nama': ['A', 'B'],
        'penghasilan': [600000, 4000000],
        'tanggungan': [7, 1],
        'kondisi_rumah': [2, 9],
        'kepemilikan_aset': [1, 8],
    })
    result = run_batch(sim, df)
    assert 'skor' in result.columns
    assert 'prioritas' in result.columns
    assert len(result) == 2
    assert result.iloc[0]['skor'] > result.iloc[1]['skor']
