"""
Shared feature definitions for MindSignal's Random Forest model.

Used by BOTH train.py (training) and predictor.py (serving) so that the exact same
preprocessing is applied at training time and prediction time.
"""
from __future__ import annotations

from typing import Iterable

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder

TARGET = "Mental_Health_Score"

NUMERIC_FEATURES = [
    "Age",
    "Avg_Daily_Usage_Hours",
    "Daily_Unlocks",
    "Study_Hours",
    "Physical_Activity_Hours",
    "Sleep_Hours_Per_Night",
]
# Stress_Level is an ordered category, so it is encoded as its rank (0..3).
STRESS_COLUMN = "Stress_Level"
STRESS_ORDER = ["Low", "Medium", "High", "Very High"]
ONEHOT_FEATURES = ["Gender", "Academic_Level", "Most_Used_Platform", "Purpose_Of_Use"]
COUNTRY_COLUMN = "Country"
# Countries with fewer than this many training rows are pooled into one "infrequent" bucket.
COUNTRY_MIN_FREQUENCY = 30

RAW_FEATURES = NUMERIC_FEATURES + [STRESS_COLUMN] + ONEHOT_FEATURES + [COUNTRY_COLUMN]
REQUIRED_COLUMNS = RAW_FEATURES + [TARGET]

# JSON field names used by the API/React app  ->  dataset column names
API_TO_COLUMN = {
    "age": "Age",
    "gender": "Gender",
    "country": "Country",
    "academic_level": "Academic_Level",
    "most_used_platform": "Most_Used_Platform",
    "purpose_of_use": "Purpose_Of_Use",
    "avg_daily_usage_hours": "Avg_Daily_Usage_Hours",
    "daily_unlocks": "Daily_Unlocks",
    "study_hours": "Study_Hours",
    "physical_activity_hours": "Physical_Activity_Hours",
    "sleep_hours_per_night": "Sleep_Hours_Per_Night",
    "stress_level": "Stress_Level",
}
COLUMN_TO_API = {v: k for k, v in API_TO_COLUMN.items()}

FEATURE_LABELS = {
    "Age": "Age",
    "Gender": "Gender",
    "Country": "Country",
    "Academic_Level": "Academic Stage",
    "Most_Used_Platform": "Most-Used Platform",
    "Purpose_Of_Use": "Purpose of Use",
    "Avg_Daily_Usage_Hours": "Screen Usage Time",
    "Daily_Unlocks": "Daily Phone Unlocks",
    "Study_Hours": "Study Hours",
    "Physical_Activity_Hours": "Physical Activity",
    "Sleep_Hours_Per_Night": "Sleep Duration",
    "Stress_Level": "Perceived Stress",
}


def build_preprocessor() -> ColumnTransformer:
    """Fit-on-train preprocessing. No scoring logic lives here; it only encodes inputs."""
    return ColumnTransformer(
        transformers=[
            ("num", "passthrough", NUMERIC_FEATURES),
            ("stress", OrdinalEncoder(categories=[STRESS_ORDER], handle_unknown="error"), [STRESS_COLUMN]),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ONEHOT_FEATURES),
            (
                "country",
                OneHotEncoder(
                    handle_unknown="infrequent_if_exist",
                    min_frequency=COUNTRY_MIN_FREQUENCY,
                    sparse_output=False,
                ),
                [COUNTRY_COLUMN],
            ),
        ],
        verbose_feature_names_out=False,
    )


def raw_feature_of(transformed_name: str) -> str:
    """Map an encoded column such as 'Gender_Male' back to its raw column 'Gender'."""
    for raw in RAW_FEATURES:
        if transformed_name == raw or transformed_name.startswith(raw + "_"):
            return raw
    raise KeyError(f"Cannot map transformed feature '{transformed_name}' to a raw feature")


def records_to_frame(records: Iterable[dict]) -> pd.DataFrame:
    """Convert API-style dicts (snake_case keys) into a model-ready DataFrame."""
    rows = [{API_TO_COLUMN[k]: v for k, v in rec.items() if k in API_TO_COLUMN} for rec in records]
    return pd.DataFrame(rows, columns=RAW_FEATURES)
