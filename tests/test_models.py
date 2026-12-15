import numpy as np

from buy import SEED
from buy.models import MIN_AUC_GAIN, choose, evaluate, fit_all


def make_xy(kind, n=6000):
    rng = np.random.default_rng(SEED)
    X = rng.normal(size=(n, 4))
    # Interaction: visits happen only when both inputs are high (a sharp rule, no linear signal).
    both = ((X[:, 0] > 0) & (X[:, 1] > 0)).astype(float)
    z = 6.0 * both - 3.0 if kind == "interaction" else 1.5 * X[:, 0] - 1.0 * X[:, 1]
    y = (rng.random(n) < 1 / (1 + np.exp(-z))).astype(int)
    return X[:4000], y[:4000], X[4000:], y[4000:]


def test_fit_all_returns_three_models_with_validation_scores():
    Xt, yt, Xv, yv = make_xy("linear")
    out = fit_all(Xt, yt, Xv, yv)
    assert set(out) == {"logistic", "boosting", "neural_net"}
    for r in out.values():
        assert {"model", "auc", "brier", "log_loss", "params"} <= set(r)
        assert 0.5 < r["auc"] <= 1.0


def test_evaluate_returns_four_numbers():
    Xt, yt, Xv, yv = make_xy("linear")
    r = fit_all(Xt, yt, Xv, yv)["logistic"]
    m = evaluate(r["model"], Xv, yv)
    assert set(m) == {"auc", "brier", "log_loss", "fit_seconds"}
    assert m["auc"] == r["auc"]


def test_choose_boosting_when_interaction():
    name, reason = choose(fit_all(*make_xy("interaction")))
    assert name == "boosting"
    assert "AUC" in reason


def test_choose_logistic_when_linear():
    name, reason = choose(fit_all(*make_xy("linear")))
    assert name == "logistic"
    assert f"{MIN_AUC_GAIN}" in reason


def test_choose_keeps_logistic_on_small_gain():
    res = {
        "logistic": {"auc": 0.70},
        "boosting": {"auc": 0.705},
        "neural_net": {"auc": 0.60},
    }
    assert choose(res)[0] == "logistic"


def _res(other_auc, key="boosting"):
    return {"logistic": {"auc": 0.70}, key: {"auc": other_auc}}


def test_reason_when_other_model_is_lower():
    name, reason = choose(_res(0.696))
    assert name == "logistic"
    assert reason == (
        "Gradient boosting scored 0.004 lower than logistic regression on validation AUC, "
        "far from the 0.010 gain needed to switch, so we kept the simpler logistic regression."
    )


def test_reason_when_other_model_is_higher_but_short():
    name, reason = choose(_res(0.704, "neural_net"))
    assert name == "logistic"
    assert reason == (
        "The neural network scored 0.004 higher on validation AUC, short of the 0.010 "
        "needed to justify a harder-to-explain model, so we kept logistic regression."
    )
    assert "neural_net" not in reason


def test_reason_when_other_model_clears_the_bar():
    name, reason = choose(_res(0.715))
    assert name == "boosting"
    assert reason == (
        "Gradient boosting beat logistic regression by 0.015 on validation AUC, "
        "enough to justify the extra complexity, so we kept it."
    )
