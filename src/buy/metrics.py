"""Scoring in one place, so each number on the page has one definition.

Terms: a "positive" is a customer who visited (y = 1). A model gives each customer a score p
between 0 and 1. We "flag" a customer when p is at or above a threshold.
"""

import numpy as np


def confusion(y, p, threshold: float) -> tuple[int, int, int, int]:
    """Return (tp, fp, fn, tn): true/false positives and false/true negatives."""
    y = np.asarray(y).astype(bool)
    flagged = np.asarray(p) >= threshold
    tp = int(np.sum(flagged & y))
    fp = int(np.sum(flagged & ~y))
    fn = int(np.sum(~flagged & y))
    tn = int(np.sum(~flagged & ~y))
    return tp, fp, fn, tn


def precision(tp: int, fp: int) -> float:
    """Share of flagged customers who are positive. 0.0 if nobody is flagged."""
    return tp / (tp + fp) if tp + fp else 0.0


def recall(tp: int, fn: int) -> float:
    """Share of positive customers who are flagged. 0.0 if there are no positives."""
    return tp / (tp + fn) if tp + fn else 0.0


def f1(tp: int, fp: int, fn: int) -> float:
    """Harmonic mean of precision and recall. 0.0 if both are 0."""
    pr, rc = precision(tp, fp), recall(tp, fn)
    return 2 * pr * rc / (pr + rc) if pr + rc else 0.0


def roc_points(y, p) -> list[tuple[float, float]]:
    """(false positive rate, true positive rate) from (0, 0) to (1, 1), one per distinct score."""
    y = np.asarray(y).astype(bool)
    p = np.asarray(p, dtype=float)
    order = np.argsort(-p, kind="stable")
    y, p = y[order], p[order]
    tps = np.cumsum(y)
    fps = np.cumsum(~y)
    # Keep the last row of each run of equal scores, so ties move together.
    last = np.r_[np.flatnonzero(np.diff(p)), len(p) - 1]
    n_pos, n_neg = tps[-1], fps[-1]
    tpr = tps[last] / n_pos if n_pos else np.zeros(len(last))
    fpr = fps[last] / n_neg if n_neg else np.zeros(len(last))
    pts = [(0.0, 0.0)] + [(float(a), float(b)) for a, b in zip(fpr, tpr, strict=True)]
    if pts[-1] != (1.0, 1.0):
        pts.append((1.0, 1.0))
    return pts


def auc(y, p) -> float:
    """Area under the ROC curve (trapezoids). 0.5 when every score is equal."""
    pts = np.array(roc_points(y, p))
    return float(np.sum(np.diff(pts[:, 0]) * (pts[1:, 1] + pts[:-1, 1]) / 2))


def brier(y, p) -> float:
    """Mean squared gap between the score and the outcome. Lower is better."""
    y = np.asarray(y, dtype=float)
    return float(np.mean((np.asarray(p, dtype=float) - y) ** 2))


def calibration_bins(y, p, n_bins: int = 10) -> list[dict]:
    """Per non-empty equal-width bin on [0, 1]: lo, hi, mean_pred, observed, count."""
    y = np.asarray(y, dtype=float)
    p = np.asarray(p, dtype=float)
    idx = np.clip((p * n_bins).astype(int), 0, n_bins - 1)
    out = []
    for i in range(n_bins):
        mask = idx == i
        if not mask.any():
            continue
        out.append(
            {
                "lo": i / n_bins,
                "hi": (i + 1) / n_bins,
                "mean_pred": float(p[mask].mean()),
                "observed": float(y[mask].mean()),
                "count": int(mask.sum()),
            }
        )
    return out


def threshold_curve(y, p, thresholds) -> list[dict]:
    """For each threshold: precision, recall, f1 and how many customers are flagged."""
    rows = []
    for t in thresholds:
        tp, fp, fn, _ = confusion(y, p, t)
        rows.append(
            {
                "threshold": float(t),
                "precision": precision(tp, fp),
                "recall": recall(tp, fn),
                "f1": f1(tp, fp, fn),
                "flagged": tp + fp,
            }
        )
    return rows
