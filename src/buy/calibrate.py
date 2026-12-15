"""Calibration: make the probabilities mean what they say.

A model is "calibrated" when, of all the times it says 70%, the event happens about 70% of the time.

Each fit below uses validation data only. Never fit a calibrator on the test set.
"""

import numpy as np
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression

from buy.metrics import brier, calibration_bins

EPS = 1e-6


def _logit(p):
    p = np.clip(np.asarray(p, dtype=float), EPS, 1 - EPS)
    return np.log(p / (1 - p)).reshape(-1, 1)


def fit_platt(p_val, y_val):
    """Platt scaling: fit a logistic curve on the logit of the score."""
    lr = LogisticRegression(C=1e6, max_iter=1000).fit(_logit(p_val), np.asarray(y_val))
    return lambda p: lr.predict_proba(_logit(p))[:, 1]


def fit_isotonic(p_val, y_val):
    """Isotonic regression: a step curve that only goes up. Returns score -> probability."""
    iso = IsotonicRegression(y_min=0.0, y_max=1.0, out_of_bounds="clip")
    iso.fit(np.asarray(p_val, dtype=float), np.asarray(y_val, dtype=float))
    return lambda p: iso.predict(np.asarray(p, dtype=float))


def compare(p_test, y_test, calibrators) -> dict:
    """Brier score and reliability bins for raw scores and each calibrator (name -> function)."""
    variants = {"raw": lambda p: np.asarray(p, dtype=float), **calibrators}
    return {
        name: {
            "brier": brier(y_test, f(p_test)),
            "calibration_bins": calibration_bins(y_test, f(p_test)),
        }
        for name, f in variants.items()
    }


def best(comparison) -> str:
    """Name with the lowest Brier score."""
    return min(comparison, key=lambda name: comparison[name]["brier"])
