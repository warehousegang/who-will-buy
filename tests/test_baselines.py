import numpy as np
import pandas as pd

from buy import SEED
from buy.baselines import BASELINES, base_rate, nobody, recent_buyers
from buy.metrics import auc, confusion, recall


def make_df(n=2000):
    rng = np.random.default_rng(SEED)
    recency = rng.integers(1, 13, n)
    # Recent customers (small recency) visit more.
    visit = (rng.random(n) < 0.4 - 0.03 * recency).astype(int)
    return pd.DataFrame({"recency": recency, "visit": visit})


def test_nobody_has_recall_zero_and_auc_half():
    df = make_df()
    p = nobody(df)
    assert len(p) == len(df)
    tp, _, fn, _ = confusion(df["visit"], p, 0.5)
    assert recall(tp, fn) == 0.0
    assert auc(df["visit"], p) == 0.5


def test_base_rate_is_train_rate_and_auc_half():
    df = make_df()
    train, test = df.iloc[:1000], df.iloc[1000:]
    p = base_rate(train, test)
    assert len(p) == len(test)
    assert np.allclose(p, train["visit"].mean())
    assert auc(test["visit"], p) == 0.5


def test_recent_buyers_beats_chance_when_recent_visit_more():
    df = make_df()
    train, test = df.iloc[:1000], df.iloc[1000:]
    p = recent_buyers(train, test)
    assert len(p) == len(test)
    assert auc(test["visit"], p) > 0.5


def test_recent_buyers_unseen_recency_gets_base_rate():
    train = pd.DataFrame({"recency": [1, 1, 2], "visit": [1, 0, 0]})
    df = pd.DataFrame({"recency": [1, 99]})
    p = recent_buyers(train, df)
    assert p[0] == 0.5
    assert p[1] == train["visit"].mean()


def test_baselines_names_and_shape():
    assert list(BASELINES) == [
        "Nobody visits",
        "Everyone at the average rate",
        "Recent buyers come back",
    ]
    df = make_df(100)
    for fn in BASELINES.values():
        assert len(fn(df, df)) == len(df)
