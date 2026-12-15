"""Ranges instead of single numbers, and a way for the model to say "I can't tell".

A range like "18% to 26%" is more honest than "22%". Any number we measure comes from one sample of
customers, and a different sample would give a different number. The range shows how much.

Terms: a "bootstrap" redraws rows from our data, with replacement, many times, and repeats the
measurement each time. The spread of those repeats is the range. We "abstain" on a customer whose
score sits so close to the threshold that we call it too close to call.
"""

import numpy as np

from buy import SEED
from buy.metrics import confusion, precision, recall
from buy.models import _logistic


def bootstrap_ci(y, p, metric, n: int = 1000, seed: int = SEED, alpha: float = 0.05):
    """Return (point, low, high): the metric on all rows, and its 2.5th and 97.5th percentiles
    over n resamples (for alpha=0.05). `metric` is called as metric(y, p)."""
    y, p = np.asarray(y), np.asarray(p)
    rng = np.random.default_rng(seed)
    point = float(metric(y, p))
    scores = []
    for _ in range(n):
        idx = rng.integers(0, len(y), len(y))
        scores.append(metric(y[idx], p[idx]))
    low, high = np.percentile(scores, [100 * alpha / 2, 100 * (1 - alpha / 2)])
    # The point can fall just outside a skewed percentile range; widen so it is always inside.
    return point, float(min(low, point)), float(max(high, point))


def bootstrap_models(X, y, n: int = 30, seed: int = SEED, C: float = 1.0) -> list:
    """Fit n logistic regressions (same pipeline as models._logistic) on bootstrap resamples."""
    X, y = np.asarray(X), np.asarray(y)
    rng = np.random.default_rng(seed)
    models = []
    for _ in range(n):
        idx = rng.integers(0, len(y), len(y))
        models.append(_logistic(C).fit(X[idx], y[idx]))
    return models


def prediction_range(models, X):
    """Return (low, middle, high) arrays: each row's 10th percentile, median and 90th percentile."""
    probs = np.array([m.predict_proba(X)[:, 1] for m in models])
    low, mid, high = np.percentile(probs, [10, 50, 90], axis=0)
    return low, mid, high


def abstain(p, threshold: float, band: float = 0.03):
    """Mask of rows too close to call: |p - threshold| < band."""
    return np.abs(np.asarray(p, dtype=float) - threshold) < band


def abstain_report(y, p, threshold: float, band: float = 0.03) -> dict:
    """Share abstained, plus precision and recall on the rows we did not abstain on."""
    y, p = np.asarray(y), np.asarray(p, dtype=float)
    skip = abstain(p, threshold, band)
    tp, fp, fn, _ = confusion(y[~skip], p[~skip], threshold)
    return {
        "abstained": float(skip.mean()) if len(p) else 0.0,
        "precision": precision(tp, fp),
        "recall": recall(tp, fn),
    }
