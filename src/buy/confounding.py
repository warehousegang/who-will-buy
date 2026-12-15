"""Did the email work? The naive answer, the adjusted answers, and the true answer.

The email was sent at random, so comparing visit rates of emailed and not-emailed customers gives
the true effect. In real life emails are rarely random: marketers send them to their best
customers. Those customers visit anyway, so the email looks better than it is. That mix-up is
"confounding": a third thing (customer value) drives both who gets the email and who visits.

Here we rebuild such a biased sample from the random data, show the naive comparison is wrong,
and show that adjusting for the targeting fields gets back to the truth.

Terms: "treated" means got the Womens E-Mail, "control" means got no email. "Stratified" means we
compare treated and control inside small groups of alike customers, then average the groups.
"IPW" (inverse propensity weighting) gives each customer a weight of one over the chance they
got the email they got, so the treated and control groups end up looking alike.
"""

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from buy import SEED
from buy.data import CATEGORICAL, PRE_EMAIL

TREATED, CONTROL = "Womens E-Mail", "No E-Mail"
CLIP = (0.05, 0.95)

NOTE = (
    "Adjustment works here because the targeting rule used only fields we can see (past spend and "
    "recency). In real life, targeting on something unrecorded, like a rep's gut feel, cannot be "
    "adjusted away. That is why randomized tests matter."
)


def _two_arms(df: pd.DataFrame) -> pd.DataFrame:
    """Keep only treated and control rows ("Mens E-Mail" is dropped)."""
    return df[df["segment"].isin([TREATED, CONTROL])]


def _rate_gap(t, y) -> float:
    """Treated visit rate minus control visit rate (nan if either arm is empty)."""
    if t.all() or not t.any():
        return float("nan")
    return float(y[t].mean() - y[~t].mean())


def _bootstrap(n_rows: int, estimate, n: int, seed: int):
    """Return (point, low, high). `estimate(idx)` measures the effect on the rows idx; the range
    is the 2.5th and 97.5th percentiles over n resamples (as in uncertainty.bootstrap_ci)."""
    rng = np.random.default_rng(seed)
    point = float(estimate(np.arange(n_rows)))
    scores = [estimate(rng.integers(0, n_rows, n_rows)) for _ in range(n)]
    low, high = np.nanpercentile(scores, [2.5, 97.5])
    return point, float(min(low, point)), float(max(high, point))


def _arrays(df: pd.DataFrame):
    arms = _two_arms(df)
    return arms, (arms["segment"] == TREATED).to_numpy(), arms["visit"].to_numpy(dtype=float)


def true_effect(df: pd.DataFrame, n: int = 1000, seed: int = SEED):
    """The email's real effect on visits, from the full randomized data: (estimate, low, high)."""
    _, t, y = _arrays(df)
    return _bootstrap(len(y), lambda i: _rate_gap(t[i], y[i]), n, seed)


def high_value(df: pd.DataFrame) -> pd.Series:
    """Best customers: spent more than the median (over `df`) and bought in the last 6 months."""
    return (df["history"] > df["history"].median()) & (df["recency"] <= 6)


def biased_sample(df: pd.DataFrame, seed: int = SEED) -> pd.DataFrame:
    """A "real-world" sample: high-value customers mostly got the email, the rest mostly did not."""
    hv = high_value(df)
    arms = _two_arms(df)
    hv, treated = hv.loc[arms.index], arms["segment"] == TREATED
    keep_prob = np.where(treated == hv, 0.85, 0.15)
    return arms[np.random.default_rng(seed).random(len(arms)) < keep_prob]


def naive_effect(sample: pd.DataFrame, n: int = 1000, seed: int = SEED):
    """Treated rate minus control rate on the biased sample: (estimate, low, high)."""
    _, t, y = _arrays(sample)
    return _bootstrap(len(y), lambda i: _rate_gap(t[i], y[i]), n, seed)


def _strata(sample: pd.DataFrame) -> np.ndarray:
    """Group id per row: history_segment x recency group (1-3, 4-6, 7-9, 10-12)."""
    group = (sample["recency"].to_numpy() - 1) // 3
    return pd.factorize(
        sample["history_segment"].astype(str) + "|" + pd.Series(group).astype(str).values
    )[0]


def _stratified(t, y, strata) -> float:
    """Size-weighted average of the treated-minus-control gap over strata that have both arms."""
    n_t = np.bincount(strata, weights=t)
    n_c = np.bincount(strata, weights=~t)
    size = n_t + n_c
    ok = (n_t > 0) & (n_c > 0)
    if not ok.any():
        return float("nan")
    y_t = np.bincount(strata, weights=y * t)
    y_c = np.bincount(strata, weights=y * ~t)
    gap = y_t[ok] / n_t[ok] - y_c[ok] / n_c[ok]
    return float(np.average(gap, weights=size[ok]))


def skipped_rows(sample: pd.DataFrame) -> int:
    """Rows in strata that lack treated or control customers (stratified_effect skips them)."""
    _, t, _ = _arrays(sample)
    strata = _strata(_two_arms(sample))
    n_t, n_c = np.bincount(strata, weights=t), np.bincount(strata, weights=~t)
    return int((n_t + n_c)[(n_t == 0) | (n_c == 0)].sum())


def stratified_effect(sample: pd.DataFrame, n: int = 1000, seed: int = SEED):
    """Effect within groups of alike customers, averaged by group size: (estimate, low, high)."""
    arms, t, y = _arrays(sample)
    strata = _strata(arms)

    def estimate(i):
        _, s = np.unique(strata[i], return_inverse=True)
        return _stratified(t[i], y[i], s)

    return _bootstrap(len(y), estimate, n, seed)


def _propensity_inputs(arms: pd.DataFrame) -> np.ndarray:
    """Pre-email columns only (never the email itself), with zip_code and channel one-hot.

    Also one indicator per history_segment x recency group: a straight-line model cannot see
    "big spender AND recent buyer", but these indicators can."""
    numeric = [c for c in PRE_EMAIL if c not in CATEGORICAL]
    X = pd.get_dummies(arms[numeric + CATEGORICAL], columns=CATEGORICAL)
    strata = pd.Series(_strata(arms), index=arms.index).astype(str).rename("stratum")
    return pd.concat([X, pd.get_dummies(strata)], axis=1).to_numpy(dtype=float)


def ipw_effect(sample: pd.DataFrame, n: int = 1000, seed: int = SEED):
    """Effect after re-weighting by the chance of getting the email: (estimate, low, high).

    The chance (propensity) comes from a logistic regression on the pre-email features, clipped to
    [0.05, 0.95] so no single customer gets a huge weight. The model is refit on every resample."""
    arms, t, y = _arrays(sample)
    X = _propensity_inputs(arms)

    def estimate(i):
        if t[i].all() or not t[i].any():
            return float("nan")
        model = make_pipeline(
            StandardScaler(), LogisticRegression(max_iter=1000, random_state=SEED)
        ).fit(X[i], t[i])
        e = np.clip(model.predict_proba(X[i])[:, 1], *CLIP)
        w_t, w_c = t[i] / e, (~t[i]) / (1 - e)
        return float((w_t * y[i]).sum() / w_t.sum() - (w_c * y[i]).sum() / w_c.sum())

    return _bootstrap(len(y), estimate, n, seed)


def summary(df: pd.DataFrame, n: int = 1000, seed: int = SEED) -> dict:
    """All four numbers, each as (estimate, low, high), and a plain-English note."""
    sample = biased_sample(df, seed)
    return {
        "true": true_effect(df, n, seed),
        "naive": naive_effect(sample, n, seed),
        "stratified": stratified_effect(sample, n, seed),
        "ipw": ipw_effect(sample, n, seed),
        "skipped_rows": skipped_rows(sample),
        "note": NOTE,
    }
