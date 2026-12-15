import numpy as np

from buy import SEED
from buy.calibrate import best, compare, fit_isotonic, fit_platt
from buy.metrics import brier


def make_scores(overconfident, n=20000):
    """True probability q; the overconfident score pushes q toward 0 and 1."""
    rng = np.random.default_rng(SEED)
    q = rng.uniform(0.05, 0.95, n)
    y = (rng.random(n) < q).astype(int)
    if overconfident:
        logit = np.log(q / (1 - q)) * 3.0
        p = 1 / (1 + np.exp(-logit))
    else:
        p = q
    half = n // 2
    return p[:half], y[:half], p[half:], y[half:]


def test_calibrators_map_into_unit_interval():
    pv, yv, pt, _ = make_scores(True)
    for fit in (fit_platt, fit_isotonic):
        out = fit(pv, yv)(np.array([-0.5, 0.0, 0.3, 1.0, 1.5]))
        assert np.all((out >= 0) & (out <= 1))
        assert np.all((fit(pv, yv)(pt) >= 0) & (fit(pv, yv)(pt) <= 1))


def test_both_methods_cut_brier_on_overconfident_scores():
    pv, yv, pt, yt = make_scores(True)
    raw = brier(yt, pt)
    for fit in (fit_platt, fit_isotonic):
        assert brier(yt, fit(pv, yv)(pt)) < 0.95 * raw


def test_isotonic_never_decreases():
    pv, yv, _, _ = make_scores(True)
    grid = np.linspace(-0.2, 1.2, 500)
    assert np.all(np.diff(fit_isotonic(pv, yv)(grid)) >= 0)


def test_calibrated_input_is_left_alone():
    pv, yv, pt, yt = make_scores(False)
    raw = brier(yt, pt)
    for fit in (fit_platt, fit_isotonic):
        assert abs(brier(yt, fit(pv, yv)(pt)) - raw) < 0.01


def test_compare_and_best():
    pv, yv, pt, yt = make_scores(True)
    cals = {"platt": fit_platt(pv, yv), "isotonic": fit_isotonic(pv, yv)}
    comp = compare(pt, yt, cals)
    assert set(comp) == {"raw", "platt", "isotonic"}
    for r in comp.values():
        assert {"brier", "calibration_bins"} <= set(r)
        assert r["calibration_bins"]
    assert best(comp) in {"platt", "isotonic"}
    assert comp[best(comp)]["brier"] == min(r["brier"] for r in comp.values())
