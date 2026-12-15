import numpy as np
import pytest
from sklearn.metrics import roc_auc_score

from buy import SEED
from buy.metrics import (
    auc,
    brier,
    calibration_bins,
    confusion,
    f1,
    precision,
    recall,
    roc_points,
    threshold_curve,
)


def test_confusion_counts_threshold_inclusive():
    y = np.array([1, 0, 1, 0])
    p = np.array([0.5, 0.5, 0.2, 0.9])
    assert confusion(y, p, 0.5) == (1, 2, 1, 0)


def test_worked_example_precision_recall():
    # 100 cases, 20 positive, 25 flagged, 15 of the flagged are positive.
    y = np.array([1] * 15 + [0] * 10 + [1] * 5 + [0] * 70)
    p = np.array([0.9] * 25 + [0.1] * 75)
    tp, fp, fn, tn = confusion(y, p, 0.5)
    assert (tp, fp, fn, tn) == (15, 10, 5, 70)
    assert precision(tp, fp) == pytest.approx(0.60)
    assert recall(tp, fn) == pytest.approx(0.75)
    assert f1(tp, fp, fn) == pytest.approx(2 * 0.6 * 0.75 / 1.35)


def test_undefined_scores_are_zero():
    assert precision(0, 0) == 0.0
    assert recall(0, 0) == 0.0
    assert f1(0, 0, 0) == 0.0


def test_roc_points_endpoints_and_one_per_distinct_score():
    y = np.array([1, 0, 1, 0, 1])
    p = np.array([0.9, 0.8, 0.8, 0.3, 0.1])
    pts = roc_points(y, p)
    assert pts[0] == (0.0, 0.0)
    assert pts[-1] == (1.0, 1.0)
    assert len(pts) == len(set(p)) + 1


def test_auc_matches_sklearn_on_random_rows():
    rng = np.random.default_rng(SEED)
    y = rng.integers(0, 2, 1000)
    p = rng.random(1000)
    assert abs(auc(y, p) - roc_auc_score(y, p)) < 1e-9
    p_ties = np.round(p, 1)
    assert abs(auc(y, p_ties) - roc_auc_score(y, p_ties)) < 1e-9


def test_auc_is_half_when_scores_equal():
    assert auc(np.array([1, 0, 1, 0]), np.full(4, 0.3)) == 0.5


def test_brier():
    assert brier(np.array([1, 0]), np.array([0.8, 0.4])) == pytest.approx((0.04 + 0.16) / 2)


def test_calibration_bins_counts_and_values():
    rng = np.random.default_rng(SEED)
    p = rng.random(500)
    y = (rng.random(500) < p).astype(int)
    bins = calibration_bins(y, p)
    assert sum(b["count"] for b in bins) == 500
    assert all(set(b) == {"lo", "hi", "mean_pred", "observed", "count"} for b in bins)
    b = calibration_bins(np.array([1, 0]), np.array([0.0, 1.0]), n_bins=2)
    assert [(x["lo"], x["hi"], x["count"]) for x in b] == [(0.0, 0.5, 1), (0.5, 1.0, 1)]
    assert b[1]["observed"] == 0.0 and b[1]["mean_pred"] == 1.0


def test_calibration_bins_skip_empty_bins():
    bins = calibration_bins(np.array([1, 0]), np.array([0.05, 0.06]))
    assert len(bins) == 1


def test_threshold_curve_flagged_never_increases():
    rng = np.random.default_rng(SEED)
    p = rng.random(300)
    y = (rng.random(300) < p).astype(int)
    rows = threshold_curve(y, p, np.linspace(0, 1, 21))
    assert set(rows[0]) == {"threshold", "precision", "recall", "f1", "flagged"}
    flagged = [r["flagged"] for r in rows]
    assert flagged == sorted(flagged, reverse=True)
    assert flagged[0] == 300
