import numpy as np
import pandas as pd

from buy import SEED
from buy.data import features
from buy.leakage import REASON, check_features, leak_demo
from buy.split import split


def make_df(n=4000):
    rng = np.random.default_rng(SEED)
    df = pd.DataFrame(
        {
            "recency": rng.integers(1, 13, n),
            "history": rng.gamma(2.0, 100.0, n),
            "mens": rng.integers(0, 2, n),
            "womens": rng.integers(0, 2, n),
            "zip_code": rng.choice(["Rural", "Surburban", "Urban"], n),
            "newbie": rng.integers(0, 2, n),
            "channel": rng.choice(["Phone", "Web", "Multichannel"], n),
            "segment": rng.choice(["Mens E-Mail", "Womens E-Mail"], n),
        }
    )
    p = 1 / (1 + np.exp(-(0.3 * (6 - df["recency"]) / 6 - 2.0)))
    df["visit"] = (rng.random(n) < p).astype(int)
    df["conversion"] = df["visit"] * (rng.random(n) < 0.98)
    # Spend above zero only happens on a visit.
    df["spend"] = df["conversion"] * rng.gamma(2.0, 40.0, n)
    return df


def test_check_features_flags_outcome_columns():
    flagged = check_features(["recency", "visit", "conversion", "spend", "spend_positive"])
    assert flagged == {c: REASON for c in ["visit", "conversion", "spend", "spend_positive"]}
    assert REASON == "known only after the outcome"


def test_check_features_passes_clean_columns():
    assert check_features(list(features(make_df()).columns)) == {}


def test_leak_demo_score_jumps_then_is_caught():
    out = leak_demo(*split(make_df()))
    assert out["leaky_auc"] > 0.95
    assert out["leaky_auc"] > out["clean_auc"]
    assert "spend_positive" in out["flagged"]
    assert list(out["flagged"]) == ["spend_positive"]
    assert isinstance(out["note"], str) and "spend_positive" in out["note"]
