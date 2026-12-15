from pathlib import Path

import pandas as pd
import pytest

from buy import data

FIXTURE = Path(__file__).parent / "fixtures" / "hillstrom_sample.csv"


@pytest.fixture
def df():
    return data.load(FIXTURE)


def test_fixture_size_and_coverage(df):
    assert 40 <= len(df) <= 60
    assert set(df["segment"]) == set(data.SEGMENTS)
    assert set(df["zip_code"]) == {"Surburban", "Rural", "Urban"}
    assert set(df["channel"]) == {"Phone", "Web", "Multichannel"}


def test_constants():
    assert data.PRE_EMAIL == [
        "recency", "history", "mens", "womens", "zip_code", "newbie", "channel",
    ]  # fmt: skip
    assert data.OUTCOMES == ["visit", "conversion", "spend"]
    assert data.SEGMENTS == ["Mens E-Mail", "Womens E-Mail", "No E-Mail"]


def test_load_names_every_missing_column(tmp_path):
    path = tmp_path / "bad.csv"
    pd.read_csv(FIXTURE).drop(columns=["visit", "spend"]).to_csv(path, index=False)
    with pytest.raises(ValueError) as err:
        data.load(path)
    assert "visit" in str(err.value) and "spend" in str(err.value)


def test_load_rejects_unknown_segment(tmp_path):
    path = tmp_path / "bad.csv"
    bad = pd.read_csv(FIXTURE)
    bad.loc[0, "segment"] = "Carrier Pigeon"
    bad.to_csv(path, index=False)
    with pytest.raises(ValueError, match="segment"):
        data.load(path)


def test_features_are_numeric_with_stable_order(df):
    x = data.features(df)
    assert list(x.columns) == [
        "recency", "history", "mens", "womens", "newbie",
        "zip_code_Rural", "zip_code_Surburban", "zip_code_Urban",
        "channel_Multichannel", "channel_Phone", "channel_Web",
        "womens_email",
    ]  # fmt: skip
    assert all(pd.api.types.is_numeric_dtype(t) for t in x.dtypes)
    assert list(data.features(df.sample(frac=1, random_state=7)).columns) == list(x.columns)
    assert len(x) == len(df)


def test_womens_email_flag(df):
    x = data.features(df)
    assert (x["womens_email"] == (df["segment"] == "Womens E-Mail").astype(int)).all()


@pytest.mark.parametrize("col", ["visit", "conversion", "spend", "segment", "history_segment"])
def test_features_exclude_leaky_columns(df, col):
    assert col not in data.features(df).columns


def test_emailed_drops_no_email(df):
    out = data.emailed(df)
    assert len(out) > 0
    assert "No E-Mail" not in set(out["segment"])
    assert len(out) == (df["segment"] != "No E-Mail").sum()
