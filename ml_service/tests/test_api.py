"""
Tests for the FastAPI service. They run against the REAL trained model in artifacts/
(run `python train.py` first). No expected scores are hard-coded: assertions check
properties that must hold for any correctly trained model.
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from features import API_TO_COLUMN, RAW_FEATURES, TARGET  # noqa: E402
from main import app  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
GOOD = {
    "age": 21, "gender": "Female", "country": "Canada", "academic_level": "Undergraduate",
    "most_used_platform": "Instagram", "purpose_of_use": "Entertainment",
    "avg_daily_usage_hours": 4.5, "daily_unlocks": 140, "study_hours": 3.5,
    "physical_activity_hours": 1.5, "sleep_hours_per_night": 7.0, "stress_level": "Medium",
}


@pytest.fixture(scope="module")
def client():
    if not (ROOT / "artifacts" / "model.joblib").exists():
        pytest.fail("Run `python train.py` before the tests.")
    with TestClient(app) as c:
        yield c


def test_health(client):
    j = client.get("/health").json()
    assert j["model_loaded"] is True and j["model_version"]


def test_predict_shape_and_range(client):
    r = client.post("/predict", json=GOOD)
    assert r.status_code == 200
    j = r.json()
    info = client.get("/model/info").json()
    lo, hi = 0, 10
    assert lo <= j["predicted_score"] <= hi
    assert j["model_version"] == info["model_version"]
    assert j["uncertainty"]["low"] <= j["predicted_score"] <= j["uncertainty"]["high"]
    assert j["category"] in {"Needs Care", "Moderate / Balanced", "Healthy / Resilient"}


def test_predict_is_deterministic(client):
    a = client.post("/predict", json=GOOD).json()["predicted_score"]
    b = client.post("/predict", json=GOOD).json()["predicted_score"]
    assert a == b


def test_shap_is_additive(client):
    """base value + sum of SHAP contributions must equal the model's own prediction."""
    j = client.post("/predict", json=GOOD).json()
    total = j["base_value"] + sum(c["impact"] for c in j["shap_contributions"])
    assert abs(total - j["predicted_score"]) < 0.02
    assert {c["feature"] for c in j["shap_contributions"]} == set(RAW_FEATURES)


def test_inputs_change_the_prediction(client):
    """The score must depend on the inputs (i.e. not a constant)."""
    scores = set()
    for sleep in (4.0, 6.0, 8.0):
        for stress in ("Low", "Very High"):
            scores.add(client.post("/predict?explain=false", json={**GOOD, "sleep_hours_per_night": sleep, "stress_level": stress}).json()["predicted_score"])
    assert len(scores) > 3


def test_recommendations_are_model_verified(client):
    j = client.post("/predict", json={**GOOD, "sleep_hours_per_night": 4.5, "stress_level": "Very High"}).json()
    for d in j["recommendation_details"]:
        variant = {**GOOD, "sleep_hours_per_night": 4.5, "stress_level": "Very High", d["feature"]: d["suggested_value"]}
        s = client.post("/predict?explain=false", json=variant).json()["predicted_score"]
        assert s == d["predicted_score_after"]
        assert d["expected_gain"] > 0


def test_batch(client):
    r = client.post("/predict/batch", json={"items": [GOOD, {**GOOD, "stress_level": "Low"}]})
    assert r.status_code == 200 and len(r.json()["predictions"]) == 2


@pytest.mark.parametrize("patch", [
    {"age": 5}, {"age": 101}, {"sleep_hours_per_night": 27}, {"sleep_hours_per_night": -1},
    {"daily_unlocks": -5}, {"daily_unlocks": 5000}, {"avg_daily_usage_hours": 28},
    {"stress_level": "Extreme"}, {"gender": "Robot"}, {"country": "   "},
    {"most_used_platform": "MySpace"}, {"study_hours": "abc"}, {"unknown_field": 1},
])
def test_validation_rejects_bad_input(client, patch):
    assert client.post("/predict", json={**GOOD, **patch}).status_code == 422


def test_missing_field_rejected(client):
    bad = {k: v for k, v in GOOD.items() if k != "stress_level"}
    assert client.post("/predict", json=bad).status_code == 422


def test_unseen_values_flagged_not_crash(client):
    j = client.post("/predict", json={**GOOD, "gender": "Other", "country": "Atlantis", "sleep_hours_per_night": 15}).json()
    assert j["is_out_of_distribution"] is True
    assert "training" in j["reliability_note"]


def test_reported_metrics_reproduce(client):
    """Recompute test metrics from the raw CSV with the saved model; they must match metrics.json."""
    import joblib
    info = client.get("/model/info").json()
    df = pd.read_csv(ROOT / "data" / "Student_Social_Media_And_Mental_Health_Impact.csv")
    df = df.drop_duplicates()
    df = df[~((df[["Physical_Activity_Hours"]] < 0).any(axis=1))].reset_index(drop=True)
    X, y = df[RAW_FEATURES], df[TARGET]
    _, Xte, _, yte = train_test_split(X, y, test_size=info["split"]["test_size"], random_state=info["random_state"])
    pipe = joblib.load(ROOT / "artifacts" / "model.joblib")
    pred = pipe.predict(Xte)
    assert abs(r2_score(yte, pred) - info["test_metrics"]["r2"]) < 1e-9
    assert abs(mean_absolute_error(yte, pred) - info["test_metrics"]["mae"]) < 1e-9


def test_dataset_summary_matches_csv(client):
    j = client.get("/dataset/summary").json()
    assert j["validation"]["rows_raw"] == 5000
    assert j["summary"]["total_records"] == j["validation"]["rows_clean"]
