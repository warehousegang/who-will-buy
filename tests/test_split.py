import numpy as np
import pandas as pd

from buy import SEED
from buy.split import split


def make_df(n=1000):
    rng = np.random.default_rng(SEED)
    return pd.DataFrame({"id": np.arange(n), "visit": (rng.random(n) < 0.15).astype(int)})


def test_sizes_are_60_20_20():
    df = make_df()
    train, val, test = split(df, seed=SEED)
    for part, share in ((train, 0.6), (val, 0.2), (test, 0.2)):
        assert abs(len(part) - share * len(df)) <= 1


def test_disjoint_and_union_is_input():
    df = make_df()
    parts = split(df, seed=SEED)
    ids = np.concatenate([p["id"].to_numpy() for p in parts])
    assert len(ids) == len(set(ids)) == len(df)
    assert set(ids) == set(df["id"])


def test_stratified_on_visit():
    df = make_df()
    for part in split(df, seed=SEED):
        assert abs(part["visit"].mean() - df["visit"].mean()) < 0.005


def test_same_seed_same_rows_and_other_seed_differs():
    df = make_df()
    a = split(df, seed=SEED)
    b = split(df, seed=SEED)
    for x, y in zip(a, b, strict=True):
        assert list(x["id"]) == list(y["id"])
    c = split(df, seed=SEED + 1)
    assert list(a[0]["id"]) != list(c[0]["id"])
