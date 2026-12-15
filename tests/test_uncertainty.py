import numpy as np

from buy.metrics import auc
from buy.uncertainty import (
    abstain,
    abstain_report,
    bootstrap_ci,
    bootstrap_models,
    prediction_range,
)


def _synthetic(n, seed=7):
    rng = np.random.default_rng(seed)
    X = rng.normal(size=(n, 3))
    p = 1 / (1 + np.exp(-(X[:, 0] - 1.5)))
    y = (rng.random(n) < p).astype(int)
    return X, y, p


def test_interval_contains_point():
    _, y, p = _synthetic(500)
    point, low, high = bootstrap_ci(y, p, auc, n=200)
    assert low <= point <= high


def test_interval_narrower_with_more_rows():
    _, y_s, p_s = _synthetic(500)
    _, y_l, p_l = _synthetic(10_000)
    _, lo_s, hi_s = bootstrap_ci(y_s, p_s, auc, n=200)
    _, lo_l, hi_l = bootstrap_ci(y_l, p_l, auc, n=200)
    assert hi_l - lo_l < hi_s - lo_s


def test_prediction_range_is_ordered():
    X, y, _ = _synthetic(500)
    models = bootstrap_models(X, y, n=10)
    assert len(models) == 10
    low, mid, high = prediction_range(models, X)
    assert np.all(low <= mid) and np.all(mid <= high)
    assert np.any(high > low)


def test_abstain_five_rows():
    p = np.array([0.10, 0.28, 0.30, 0.331, 0.60])
    mask = abstain(p, threshold=0.3, band=0.03)
    assert mask.tolist() == [False, True, True, False, False]


def test_abstain_report_five_rows():
    y = np.array([0, 1, 0, 1, 1])
    p = np.array([0.10, 0.28, 0.30, 0.331, 0.60])
    r = abstain_report(y, p, threshold=0.3, band=0.03)
    # Kept rows: 0.10 (y=0, not flagged), 0.331 (y=1, flagged), 0.60 (y=1, flagged).
    assert r["abstained"] == 0.4
    assert r["precision"] == 1.0
    assert r["recall"] == 1.0
