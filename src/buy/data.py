"""Load the Hillstrom email data and build inputs that were known before the email went out.

Using anything learned after the email (visit, conversion, spend) would be "leakage": the model
would see the answer. So `features` only keeps the pre-email columns.
"""

from pathlib import Path

import pandas as pd

PRE_EMAIL = ["recency", "history", "mens", "womens", "zip_code", "newbie", "channel"]
OUTCOMES = ["visit", "conversion", "spend"]
SEGMENTS = ["Mens E-Mail", "Womens E-Mail", "No E-Mail"]
COLUMNS = ["recency", "history_segment", "history", "mens", "womens", "zip_code", "newbie",
           "channel", "segment", "visit", "conversion", "spend"]  # fmt: skip
CATEGORICAL = ["zip_code", "channel"]


def load(path: str | Path) -> pd.DataFrame:
    """Read the CSV and check its columns and segment values."""
    df = pd.read_csv(path)
    missing = [c for c in COLUMNS if c not in df.columns]
    if missing:
        raise ValueError(f"Missing columns: {', '.join(missing)}")
    unknown = sorted(set(df["segment"]) - set(SEGMENTS), key=str)
    if unknown:
        raise ValueError(f"Unknown segment values: {unknown}; expected one of {SEGMENTS}")
    return df


def features(df: pd.DataFrame) -> pd.DataFrame:
    """Numeric model inputs: pre-email columns, one-hot zip_code and channel, womens_email."""
    numeric = [c for c in PRE_EMAIL if c not in CATEGORICAL]
    parts = [df[numeric].astype(float)]
    for col in CATEGORICAL:
        # Sorted categories keep the column order the same for any input row order.
        levels = sorted(df[col].unique())
        parts.append(
            pd.DataFrame({f"{col}_{v}": (df[col] == v).astype(int) for v in levels}, index=df.index)
        )
    parts.append((df["segment"] == "Womens E-Mail").astype(int).rename("womens_email").to_frame())
    return pd.concat(parts, axis=1)


def emailed(df: pd.DataFrame) -> pd.DataFrame:
    """Only the customers who were sent an email (drops the "No E-Mail" control group)."""
    return df[df["segment"] != "No E-Mail"]
