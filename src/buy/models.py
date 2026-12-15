"""Three model families, tuned on validation only, and the rule that picks one.

Terms: "validation" is data held back to compare choices. "Log loss" punishes confident wrong
scores; lower is better. "AUC" is the chance a random visitor scores above a random non-visitor.

The rule: a more complex model has to earn its place. Logistic regression trains faster and is
easier to explain, so we keep it unless another model's validation AUC beats it by at least
MIN_AUC_GAIN. No function here takes test data.
"""

import time
from itertools import product

from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from buy import SEED
from buy.metrics import auc, brier

MIN_AUC_GAIN = 0.01


def _logistic(C):
    return make_pipeline(
        StandardScaler(), LogisticRegression(C=C, max_iter=1000, random_state=SEED)
    )


def _boosting(max_depth, learning_rate):
    return HistGradientBoostingClassifier(
        max_depth=max_depth, learning_rate=learning_rate, max_iter=300, random_state=SEED
    )


def _neural_net(alpha):
    return make_pipeline(
        StandardScaler(),
        MLPClassifier(
            hidden_layer_sizes=(32, 16),
            alpha=alpha,
            max_iter=200,
            early_stopping=True,
            random_state=SEED,
        ),
    )


# name -> (builder, grid of settings)
CANDIDATES = {
    "logistic": (_logistic, {"C": [0.01, 0.1, 1, 10]}),
    "boosting": (_boosting, {"max_depth": [3, 6], "learning_rate": [0.05, 0.1]}),
    "neural_net": (_neural_net, {"alpha": [1e-4, 1e-3]}),
}


def evaluate(model, X, y) -> dict:
    """AUC, Brier, log loss and seconds spent scoring (fit_all stores fit time)."""
    start = time.perf_counter()
    p = model.predict_proba(X)[:, 1]
    seconds = time.perf_counter() - start
    return {
        "auc": auc(y, p),
        "brier": brier(y, p),
        "log_loss": float(log_loss(y, p, labels=[0, 1])),
        "fit_seconds": seconds,
    }


def fit_all(X_train, y_train, X_val, y_val) -> dict:
    """Fit each family on train, pick its settings by validation log loss, report validation scores.

    Returns {name: {"model", "params", "auc", "brier", "log_loss", "fit_seconds"}}.
    """
    out = {}
    for name, (build, grid) in CANDIDATES.items():
        best = None
        for values in product(*grid.values()):
            params = dict(zip(grid, values, strict=True))
            model = build(**params)
            start = time.perf_counter()
            model.fit(X_train, y_train)
            seconds = time.perf_counter() - start
            scores = evaluate(model, X_val, y_val)
            if best is None or scores["log_loss"] < best["log_loss"]:
                best = {"model": model, "params": params, **scores, "fit_seconds": seconds}
        out[name] = best
    return out


PLAIN_NAMES = {"boosting": "gradient boosting", "neural_net": "the neural network"}


def choose(val_results: dict) -> tuple[str, str]:
    """Return (name, one-sentence reason). Logistic wins unless another beats it by MIN_AUC_GAIN."""
    base = val_results["logistic"]["auc"]
    others = {k: v["auc"] for k, v in val_results.items() if k != "logistic"}
    name = max(others, key=others.get)
    gap = others[name] - base
    label = PLAIN_NAMES[name][0].upper() + PLAIN_NAMES[name][1:]
    bar = f"{MIN_AUC_GAIN:.3f}"
    if gap >= MIN_AUC_GAIN:
        return name, (
            f"{label} beat logistic regression by {gap:.3f} on validation AUC, "
            "enough to justify the extra complexity, so we kept it."
        )
    if gap <= 0:
        return "logistic", (
            f"{label} scored {-gap:.3f} lower than logistic regression on validation AUC, "
            f"far from the {bar} gain needed to switch, so we kept the simpler "
            "logistic regression."
        )
    return "logistic", (
        f"{label} scored {gap:.3f} higher on validation AUC, short of the {bar} needed "
        "to justify a harder-to-explain model, so we kept logistic regression."
    )
