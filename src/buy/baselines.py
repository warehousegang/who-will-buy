"""Simple rules every model has to beat. Each returns one probability of a visit per row of `df`.

The rates are learned from the train frame only.
"""

import numpy as np
import pandas as pd


def nobody(df: pd.DataFrame) -> np.ndarray:
    """0 for everyone."""
    return np.zeros(len(df))


def base_rate(train: pd.DataFrame, df: pd.DataFrame) -> np.ndarray:
    """The train visit rate for everyone."""
    return np.full(len(df), float(train["visit"].mean()))


def recent_buyers(train: pd.DataFrame, df: pd.DataFrame) -> np.ndarray:
    """The train visit rate for the customer's `recency` (months since last purchase).

    A recency value not seen in train gets the base rate.
    """
    rate_by_recency = train.groupby("recency")["visit"].mean()
    rates = df["recency"].map(rate_by_recency).fillna(float(train["visit"].mean()))
    return rates.to_numpy(dtype=float)


# Every baseline takes (train, df) so callers can treat them the same way.
BASELINES = {
    "Nobody visits": lambda train, df: nobody(df),
    "Everyone at the average rate": base_rate,
    "Recent buyers come back": recent_buyers,
}
