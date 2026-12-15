"""Split the emailed customers once into train, validation and test.

Train (60%) fits models. Validation (20%) picks and calibrates the model. Test (20%) is scored
once, at the end, and nothing is tuned on it.

The split is random because this data has no dates. With dated data a random split would let the
model learn from the future, so you would train on older rows and test on the newest. Here we
stratify on `visit`: each part keeps the same share of visitors as the whole.
"""

import pandas as pd
from sklearn.model_selection import train_test_split

from buy import SEED


def split(df: pd.DataFrame, seed: int = SEED) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Return (train, validation, test) frames of 60%, 20% and 20%, stratified on `visit`."""
    train, rest = train_test_split(df, train_size=0.6, stratify=df["visit"], random_state=seed)
    val, test = train_test_split(rest, train_size=0.5, stratify=rest["visit"], random_state=seed)
    return train, val, test
