"""The leakage trap: a column that is only known after the outcome makes the score look great.

Terms: "leakage" means the model sees information it would not have when it must predict. "AUC" is
the chance a random visitor scores above a random non-visitor.

The test for every input: "Would I know this at the moment I make the prediction?"
If the answer is no, the column must not be a feature. `leak_demo` is the only place in this
package that uses a leaky column, and only to show the harm.
"""

import pandas as pd

from buy.data import OUTCOMES, features
from buy.metrics import auc
from buy.models import _logistic

REASON = "known only after the outcome"
LEAKY = "spend_positive"


def check_features(columns) -> dict[str, str]:
    """Return {column: reason} for each column that comes from an outcome (or starts with one)."""
    return {c: REASON for c in columns if str(c).startswith(tuple(OUTCOMES))}


def _clean(df: pd.DataFrame, columns=None) -> pd.DataFrame:
    X = features(df)
    return X if columns is None else X.reindex(columns=columns, fill_value=0)


def leak_demo(train: pd.DataFrame, val: pd.DataFrame, test: pd.DataFrame) -> dict:
    """Train logistic regression with and without `spend_positive` (1 if spend > 0).

    `val` is accepted so the call matches the other steps; nothing is tuned here. Returns
    clean and leaky test AUC, the `check_features` result for the leaky set, and a plain note.
    """
    X_train = _clean(train)
    cols = list(X_train.columns)
    y_train = train["visit"]
    y_test = test["visit"]

    def score(extra: bool) -> float:
        def prep(df, base):
            X = base if base is not None else _clean(df, cols)
            return X.assign(**{LEAKY: (df["spend"] > 0).astype(int)}) if extra else X

        model = _logistic(1.0).fit(prep(train, X_train), y_train)
        return auc(y_test, model.predict_proba(prep(test, None))[:, 1])

    clean_auc, leaky_auc = score(False), score(True)
    flagged = check_features(cols + [LEAKY])
    note = (
        f"Adding {LEAKY} lifted test AUC from {clean_auc:.3f} to {leaky_auc:.3f} because spend is "
        "only known after the visit, so the model was handed the answer; check_features catches it."
    )
    return {"clean_auc": clean_auc, "leaky_auc": leaky_auc, "flagged": flagged, "note": note}
