"""Run the whole pipeline and write `results.json`, the one file the page reads.

Usage: python -m buy.report <csv> <out.json>

Order matters. Models are fit on train, the model is chosen and calibrated on validation, and only
then is the test set scored. Nothing is tuned on test. The test-set numbers are reported, and the
threshold and calibrator are picked from validation.
"""

import json
import sys
from pathlib import Path

import numpy as np
from sklearn.metrics import log_loss

from buy import SEED, confounding
from buy.baselines import BASELINES
from buy.calibrate import compare, fit_isotonic, fit_platt
from buy.data import emailed, features, load
from buy.leakage import leak_demo
from buy.metrics import auc, brier, confusion, precision, recall, roc_points, threshold_curve
from buy.models import CANDIDATES, choose, fit_all
from buy.split import split
from buy.uncertainty import (
    abstain_report,
    bootstrap_ci,
    bootstrap_models,
    prediction_range,
)

THRESHOLDS = [round(0.02 * i, 2) for i in range(1, 31)]  # 0.02 to 0.60
MAX_ROC_POINTS = 200
SPLIT_NOTE = (
    "The split is random because this data has no dates. With dated data we would train on older "
    "rows and test on the newest."
)


def score_test(model, X) -> np.ndarray:
    """Score the test set. The only place a model sees test rows."""
    return model.predict_proba(X)[:, 1]


def _safe(fit, p, y):
    """Fit a calibrator; if `y` has only one class, fall back to that constant rate."""
    y = np.asarray(y)
    if len(set(y.tolist())) < 2:
        rate = float(y.mean()) if len(y) else 0.0
        return lambda q: np.full(len(np.asarray(q)), rate)
    return fit(p, y)


def _pick_calibrator(p_val, y_val, calibrators) -> str:
    """Choose by Brier score on validation, with each calibrator fit on one half and scored on the
    other half (a fit scored on its own rows would flatter isotonic). Ties keep the first name."""
    p_val, y_val = np.asarray(p_val), np.asarray(y_val)
    half = np.arange(len(y_val)) % 2 == 0
    totals = {"raw": 0.0, **{name: 0.0 for name in calibrators}}
    for fit_part, eval_part in [(half, ~half), (~half, half)]:
        for name, fit in calibrators.items():
            f = _safe(fit, p_val[fit_part], y_val[fit_part])
            totals[name] += brier(y_val[eval_part], f(p_val[eval_part]))
        totals["raw"] += brier(y_val[eval_part], p_val[eval_part])
    return min(totals, key=totals.get)


def _thin(points, limit=MAX_ROC_POINTS) -> list:
    """Keep at most `limit` points, evenly spaced, always including both ends."""
    if len(points) <= limit:
        return [list(p) for p in points]
    keep = np.unique(np.linspace(0, len(points) - 1, limit).round().astype(int))
    return [list(points[i]) for i in keep]


def _roc(y, p) -> dict:
    return {"auc": auc(y, p), "points": _thin(roc_points(y, p))}


def _scores(y, p) -> dict:
    return {
        "auc": auc(y, p),
        "brier": brier(y, p),
        "log_loss": float(log_loss(y, p, labels=[0, 1])),
    }


def _rare_event(name, params, X_train, X_test, train, test) -> dict:
    """Same model type, trained to predict `conversion`. Precision among the top 10% scored."""
    y_train, y_test = train["conversion"].to_numpy(), test["conversion"].to_numpy()
    if len(set(y_train.tolist())) < 2:
        p = np.zeros(len(y_test))
    else:
        p = score_test(CANDIDATES[name][0](**params).fit(X_train, y_train), X_test)
    top = np.argsort(-p, kind="stable")[: max(1, int(np.ceil(0.1 * len(p))))]
    return {
        "model": name,
        "rate": float(y_train.mean()),
        "test_auc": auc(y_test, p),
        "precision_top10": float(y_test[top].mean()),
        "top10_count": int(len(top)),
        "note": "AUC can look good while precision stays low when the event is rare.",
    }


def _round(x):
    """Round floats to 4 decimals, turn tuples and numpy numbers into plain JSON types."""
    if isinstance(x, dict):
        return {str(k): _round(v) for k, v in x.items()}
    if isinstance(x, list | tuple | np.ndarray):
        return [_round(v) for v in x]
    if isinstance(x, np.integer):
        return int(x)
    if isinstance(x, float | np.floating):
        return round(float(x), 4)
    return x


def build(df) -> dict:
    """Run every step on the loaded data and return the results as a dict."""
    em = emailed(df)
    train, val, test = split(em)
    X_all = features(em)
    X_train, X_val, X_test = (X_all.loc[part.index] for part in (train, val, test))
    y_train, y_val, y_test = (part["visit"].to_numpy() for part in (train, val, test))

    # 1. Fit, choose and calibrate using train and validation only.
    fitted = fit_all(X_train, y_train, X_val, y_val)
    name, reason = choose(fitted)
    model = fitted[name]["model"]
    p_val = model.predict_proba(X_val)[:, 1]
    calibrators = {"platt": fit_platt, "isotonic": fit_isotonic}
    best_cal = _pick_calibrator(p_val, y_val, calibrators)
    fits = {k: _safe(f, p_val, y_val) for k, f in calibrators.items()}
    calibrate = fits.get(best_cal, lambda p: np.asarray(p, dtype=float))
    curve_val = threshold_curve(y_val, calibrate(p_val), THRESHOLDS)
    default = max(curve_val, key=lambda r: r["f1"])["threshold"]  # first best F1 wins ties

    # 2. Only now score the test set.
    raw = {k: score_test(v["model"], X_test) for k, v in fitted.items()}
    p_test = calibrate(raw[name])
    base = {k: f(train, test) for k, f in BASELINES.items()}
    best_base = max(base, key=lambda k: auc(y_test, base[k]))

    def at(p):
        tp, fp, fn, _ = confusion(y_test, p, default)
        return {"precision": precision(tp, fp), "recall": recall(tp, fn)}

    ex = test.iloc[:5]
    low, mid, high = prediction_range(bootstrap_models(X_train, y_train), X_test.iloc[:5])
    point_auc, auc_lo, auc_hi = bootstrap_ci(y_test, p_test, auc)
    point_br, br_lo, br_hi = bootstrap_ci(y_test, p_test, brier)
    comparison = compare(raw[name], y_test, fits)
    return _round(
        {
            "meta": {
                "rows": len(df),
                "emailed_rows": len(em),
                "visit_rate": df["visit"].mean(),
                "conversion_rate": df["conversion"].mean(),
                "split_sizes": {"train": len(train), "validation": len(val), "test": len(test)},
                "seed": SEED,
                "split_note": SPLIT_NOTE,
            },
            "baselines": [
                {"name": k, "auc": auc(y_test, p), "brier": brier(y_test, p), **at(p)}
                for k, p in base.items()
            ],
            "models": {
                "chosen": name,
                "reason": reason,
                "results": {
                    k: {
                        "params": v["params"],
                        "val": {m: v[m] for m in ("auc", "brier", "log_loss")},
                        "test": _scores(y_test, raw[k]),
                    }
                    for k, v in fitted.items()
                },
            },
            "threshold_curve": {
                "rows": threshold_curve(y_test, p_test, THRESHOLDS),
                "default_threshold": default,
            },
            "roc": {
                **{k: _roc(y_test, p) for k, p in raw.items()},
                "best_baseline": {"name": best_base, **_roc(y_test, base[best_base])},
            },
            "calibration": {**comparison, "best": best_cal},
            "uncertainty": {
                "auc": dict(
                    zip(("point", "low", "high"), (point_auc, auc_lo, auc_hi), strict=True)
                ),
                "brier": dict(zip(("point", "low", "high"), (point_br, br_lo, br_hi), strict=True)),
                "abstain": abstain_report(y_test, p_test, default),
                "examples": [
                    {
                        "recency": int(r.recency),
                        "history": float(r.history),
                        "low": lo,
                        "middle": m,
                        "high": hi,
                    }
                    for r, lo, m, hi in zip(ex.itertuples(), low, mid, high, strict=True)
                ],
                "examples_note": "Ranges (10th to 90th percentile) from 30 logistic models fit on "
                "resampled train rows.",
            },
            "leakage": leak_demo(train, val, test),
            "confounding": confounding.summary(df),
            "rare_event": _rare_event(name, fitted[name]["params"], X_train, X_test, train, test),
        }
    )


def main(argv=None) -> None:
    csv_path, out_path = (argv if argv is not None else sys.argv[1:])[:2]
    results = build(load(csv_path))
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    Path(out_path).write_text(json.dumps(results, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
