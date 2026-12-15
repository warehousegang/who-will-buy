import numpy as np
import pandas as pd

from buy.confounding import (
    biased_sample,
    high_value,
    ipw_effect,
    naive_effect,
    skipped_rows,
    stratified_effect,
    summary,
    true_effect,
)

TRUE = 0.05


def _synthetic(n=20_000, seed=7):
    """Randomized email (true effect 0.05) where "high value" customers also visit more often."""
    rng = np.random.default_rng(seed)
    recency = rng.integers(1, 13, n)
    history = rng.gamma(2.0, 100.0, n)
    df = pd.DataFrame(
        {
            "recency": recency,
            "history": history,
            "history_segment": np.where(history > np.median(history), "high", "low"),
            "mens": rng.integers(0, 2, n),
            "womens": rng.integers(0, 2, n),
            "zip_code": rng.choice(["Urban", "Rural"], n),
            "newbie": rng.integers(0, 2, n),
            "channel": rng.choice(["Web", "Phone"], n),
            "segment": rng.choice(["Womens E-Mail", "No E-Mail", "Mens E-Mail"], n),
        }
    )
    df["visit"] = (
        rng.random(n) < 0.10 + 0.25 * high_value(df) + TRUE * (df["segment"] == "Womens E-Mail")
    ).astype(int)
    return df


def test_high_value_uses_median_and_recency():
    df = pd.DataFrame({"history": [1, 2, 3, 4], "recency": [1, 7, 6, 2]})
    assert high_value(df).tolist() == [False, False, True, True]


def test_true_effect_and_mens_dropped():
    df = _synthetic()
    est, low, high = true_effect(df, n=200)
    assert abs(est - TRUE) < 0.02 and low <= est <= high


def test_biased_sample_favours_treated_high_value():
    df = _synthetic()
    s = biased_sample(df)
    assert set(s["segment"]) == {"Womens E-Mail", "No E-Mail"}
    hv = high_value(df).loc[s.index]
    treated = s["segment"] == "Womens E-Mail"
    assert hv[treated].mean() > 0.6 and hv[~treated].mean() < 0.4
    assert biased_sample(df).index.equals(s.index)  # same seed, same sample


def test_naive_is_wrong_but_adjustment_recovers_truth():
    s = biased_sample(_synthetic())
    naive, _, _ = naive_effect(s, n=50)
    strat, _, _ = stratified_effect(s, n=50)
    ipw, low, high = ipw_effect(s, n=20)
    print(f"naive={naive:.4f} stratified={strat:.4f} ipw={ipw:.4f} [{low:.4f}, {high:.4f}]")
    assert abs(naive - TRUE) > 0.03
    assert abs(strat - TRUE) < 0.01
    assert abs(ipw - TRUE) < 0.01
    assert low <= ipw <= high


def test_stratified_skips_and_reports_missing_group_strata():
    s = biased_sample(_synthetic())
    extra = s.iloc[:3].copy()
    extra["history_segment"] = "only-treated"
    extra["segment"] = "Womens E-Mail"
    s2 = pd.concat([s, extra], ignore_index=True)
    assert skipped_rows(s2) == 3
    est, _, _ = stratified_effect(s2, n=5)
    assert abs(est - TRUE) < 0.01


def test_summary_has_four_numbers_and_note():
    out = summary(_synthetic(), n=10)
    for key in ["true", "naive", "stratified", "ipw"]:
        assert len(out[key]) == 3
    assert "unrecorded" in out["note"] and "randomized" in out["note"]
