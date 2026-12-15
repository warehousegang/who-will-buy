import json
from pathlib import Path

import pytest

from buy import report

FIXTURE = Path(__file__).parent / "fixtures" / "hillstrom_sample.csv"
KEYS = {
    "meta", "baselines", "models", "threshold_curve", "roc", "calibration",
    "uncertainty", "leakage", "confounding", "rare_event",
}  # fmt: skip


@pytest.fixture(scope="module")
def out_file(tmp_path_factory):
    path = tmp_path_factory.mktemp("report") / "out.json"
    report.main([str(FIXTURE), str(path)])
    return path


@pytest.fixture(scope="module")
def results(out_file):
    return json.loads(out_file.read_text())


def test_has_every_key(results):
    assert set(results) == KEYS


def test_meta_and_split(results):
    meta = results["meta"]
    assert meta["seed"] == 7
    assert meta["rows"] == 47
    assert sum(meta["split_sizes"].values()) == meta["emailed_rows"]
    assert "random" in meta["split_note"] and "dates" in meta["split_note"]


def test_threshold_curve_grid(results):
    tc = results["threshold_curve"]
    ts = [r["threshold"] for r in tc["rows"]]
    assert ts[0] == 0.02 and ts[-1] == 0.6 and len(ts) == 30
    assert tc["default_threshold"] in ts


def test_models_and_choice(results):
    models = results["models"]
    assert set(models["results"]) == {"logistic", "boosting", "neural_net"}
    assert models["chosen"] in models["results"] and models["reason"]
    assert results["calibration"]["best"] in {"raw", "platt", "isotonic"}


def test_roc_is_capped(results):
    assert all(len(r["points"]) <= 200 for r in results["roc"].values())


def test_uncertainty_examples(results):
    ex = results["uncertainty"]["examples"]
    assert len(ex) == 5 and {"recency", "history", "low", "middle", "high"} <= set(ex[0])


def test_test_set_scored_after_choice_and_calibration(monkeypatch):
    events = []

    def spy(name):
        real = getattr(report, name)

        def wrapped(*a, **k):
            events.append(name)
            return real(*a, **k)

        monkeypatch.setattr(report, name, wrapped)

    for name in ["choose", "fit_platt", "fit_isotonic", "score_test"]:
        spy(name)
    report.build(report.load(FIXTURE))
    first_test = events.index("score_test")
    assert {"choose", "fit_platt", "fit_isotonic"} <= set(events[:first_test])


def test_two_runs_are_byte_identical(out_file, tmp_path):
    again = tmp_path / "again.json"
    report.main([str(FIXTURE), str(again)])
    assert again.read_bytes() == out_file.read_bytes()


def test_floats_have_four_decimals(out_file):
    def check(x):
        if isinstance(x, float):
            assert x == round(x, 4)
        elif isinstance(x, dict):
            list(map(check, x.values()))
        elif isinstance(x, list):
            list(map(check, x))

    check(json.loads(out_file.read_text()))
