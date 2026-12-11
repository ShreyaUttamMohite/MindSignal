"""
Serving logic: loads the trained pipeline and produces predictions + explanations.

The wellness score is ALWAYS pipeline.predict(...) from the trained RandomForest.
Explanations are SHAP values from shap.TreeExplainer on that same forest, and the
recommendations come from re-running the model on modified inputs (counterfactuals).
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

from features import FEATURE_LABELS, STRESS_ORDER, raw_feature_of, records_to_frame

ARTIFACT_DIR = Path(__file__).resolve().parent / "artifacts"

# Presentation bands for the 0-10 score (display labels only; they do not affect the score).
NEEDS_CARE_BELOW = 5.0
HEALTHY_AT_OR_ABOVE = 7.5
MIN_RECOMMENDATION_GAIN = 0.05  # ignore model-estimated gains smaller than this (points)

BAND_STYLES = {
    "Needs Care": (
        "#EF4444",
        "Your responses are associated with lower predicted wellness. The suggestions below show which habit changes the model estimates would help most.",
    ),
    "Moderate / Balanced": (
        "#E3B341",
        "Your predicted wellness is in the middle of the range, with some identifiable opportunities for improvement.",
    ),
    "Healthy / Resilient": (
        "#10B981",
        "Your habits are associated with a high predicted wellness score in the training data.",
    ),
}


class ModelNotReady(RuntimeError):
    pass


def categorize(score: float) -> str:
    if score < NEEDS_CARE_BELOW:
        return "Needs Care"
    if score >= HEALTHY_AT_OR_ABOVE:
        return "Healthy / Resilient"
    return "Moderate / Balanced"


class Predictor:
    def __init__(self, artifact_dir: Path = ARTIFACT_DIR):
        model_path = artifact_dir / "model.joblib"
        metrics_path = artifact_dir / "metrics.json"
        if not model_path.exists() or not metrics_path.exists():
            raise ModelNotReady(
                "Trained model not found. Run `python train.py` inside ml_service first."
            )
        self.pipeline = joblib.load(model_path)
        self.metrics: dict[str, Any] = json.loads(metrics_path.read_text(encoding="utf-8"))
        self.version: str = self.metrics["model_version"]
        self.meta = self.metrics["serving_metadata"]
        self.halfwidth = self.metrics["error_band"]["halfwidth"]

        self.prep = self.pipeline.named_steps["prep"]
        self.forest = self.pipeline.named_steps["model"]
        self.feature_names = list(self.prep.get_feature_names_out())
        self.raw_of = [raw_feature_of(n) for n in self.feature_names]
        self._explainer = None  # built lazily (shap import is slow)

    # ------------------------------------------------------------------ helpers
    def _canonical_country(self, country: str) -> str:
        wanted = country.strip().lower()
        for known in self.meta["known_countries"]:
            if known.lower() == wanted:
                return known
        return country.strip()

    def _explainer_obj(self):
        if self._explainer is None:
            import shap

            self._explainer = shap.TreeExplainer(self.forest)
        return self._explainer

    def _frame(self, records: list[dict]) -> pd.DataFrame:
        recs = [dict(r, country=self._canonical_country(r["country"])) for r in records]
        return records_to_frame(recs)

    def _notes(self, rec: dict) -> list[str]:
        notes = []
        rngs = self.meta["feature_ranges"]
        labels = {
            "Age": ("age", "years"),
            "Avg_Daily_Usage_Hours": ("avg_daily_usage_hours", "h/day"),
            "Daily_Unlocks": ("daily_unlocks", "unlocks/day"),
            "Study_Hours": ("study_hours", "h/day"),
            "Physical_Activity_Hours": ("physical_activity_hours", "h/day"),
            "Sleep_Hours_Per_Night": ("sleep_hours_per_night", "h/night"),
        }
        for col, (key, unit) in labels.items():
            v, r = rec[key], rngs[col]
            if v < r["min"] or v > r["max"]:
                notes.append(
                    f"{FEATURE_LABELS[col]} ({v:g} {unit}) is outside the training range "
                    f"{r['min']:g}-{r['max']:g}; a Random Forest cannot extrapolate beyond data it has seen."
                )
        for col in ("Gender", "Academic_Level", "Most_Used_Platform", "Purpose_Of_Use"):
            key = [k for k, c in __import__("features").API_TO_COLUMN.items() if c == col][0]
            if rec[key] not in self.meta["known_categories"][col]:
                notes.append(f"{FEATURE_LABELS[col]} '{rec[key]}' does not appear in the training data and is ignored by the model.")
        if self._canonical_country(rec["country"]) not in self.meta["frequent_countries"]:
            notes.append("Country is rare/unseen in the training data and is grouped with other infrequent countries.")
        if rec["study_hours"] + rec["avg_daily_usage_hours"] + rec["sleep_hours_per_night"] > 24:
            notes.append("Study + screen + sleep hours exceed 24h, which is physically implausible.")
        return notes

    # --------------------------------------------------------------- prediction
    def score_only(self, records: list[dict]) -> np.ndarray:
        return self.pipeline.predict(self._frame(records))

    def predict(self, records: list[dict], explain: bool = True) -> list[dict]:
        frame = self._frame(records)
        scores = self.pipeline.predict(frame)
        Xt = self.prep.transform(frame)
        # spread of the individual trees (model disagreement)
        tree_preds = np.stack([t.predict(Xt) for t in self.forest.estimators_])
        tree_std = tree_preds.std(axis=0)

        shap_vals = base = None
        if explain:
            ex = self._explainer_obj()
            shap_vals = ex.shap_values(Xt, check_additivity=False)
            base = float(np.ravel(ex.expected_value)[0])

        out = []
        for i, rec in enumerate(records):
            score = float(scores[i])
            category = categorize(score)
            color, summary = BAND_STYLES[category]
            notes = self._notes(rec)
            item: dict[str, Any] = {
                "predicted_score": round(score, 2),
                "category": category,
                "band_color": color,
                "summary_text": summary,
                "model_version": self.version,
                "uncertainty": {
                    "low": round(max(self.meta["target_min"], score - self.halfwidth), 2),
                    "high": round(min(self.meta["target_max"], score + self.halfwidth), 2),
                    "level": self.metrics["error_band"]["level"],
                    "halfwidth": round(self.halfwidth, 3),
                    "tree_std": round(float(tree_std[i]), 3),
                },
                "is_out_of_distribution": bool(notes),
                "reliability_note": (
                    "Input is within the range of the training data."
                    if not notes else " ".join(notes)
                ),
                "shap_contributions": [],
                "base_value": None,
                "recommendations": [],
                "recommendation_details": [],
            }
            if explain:
                item["base_value"] = round(base, 3)
                item["shap_contributions"] = self._contributions(rec, frame.iloc[i], shap_vals[i])
                details = self._recommendations(rec, score)
                item["recommendation_details"] = details
                item["recommendations"] = [d["text"] for d in details] or [
                    f"The model finds no single habit change within the range of the training data that raises your predicted score by more than {MIN_RECOMMENDATION_GAIN} points."
                ]
            out.append(item)
        return out

    # ------------------------------------------------------------- explanations
    def _contributions(self, rec: dict, row: pd.Series, sv: np.ndarray) -> list[dict]:
        grouped: dict[str, float] = {}
        for val, raw in zip(sv, self.raw_of):
            grouped[raw] = grouped.get(raw, 0.0) + float(val)
        units = {
            "Avg_Daily_Usage_Hours": " hrs/day", "Study_Hours": " hrs/day",
            "Physical_Activity_Hours": " hrs/day", "Sleep_Hours_Per_Night": " hrs/night",
            "Daily_Unlocks": " unlocks", "Age": " yrs",
        }
        items = []
        for raw, impact in grouped.items():
            v = row[raw]
            value = f"{v:g}{units.get(raw, '')}" if isinstance(v, (int, float, np.number)) else str(v)
            label = FEATURE_LABELS[raw]
            direction = "positive" if impact >= 0 else "negative"
            items.append({
                "feature": raw,
                "label": label,
                "value": value,
                "impact": round(impact, 3),
                "direction": direction,
                "description": (
                    f"Model-based (SHAP): this value {'raises' if impact >= 0 else 'lowers'} the predicted score by "
                    f"{abs(impact):.2f} points compared with the average training student."
                ),
            })
        items.sort(key=lambda d: -abs(d["impact"]))
        return items

    # --------------------------------------------------------- recommendations
    def _recommendations(self, rec: dict, current: float) -> list[dict]:
        """For each adjustable habit, ask the model what happens if it changes; report the best step."""
        rngs = self.meta["feature_ranges"]
        cands: list[tuple[str, str, Any, str]] = []  # (feature_key, column, new_value, template)

        def clamp(col, v):
            return float(min(max(v, rngs[col]["min"]), rngs[col]["max"]))

        levers = [
            ("sleep_hours_per_night", "Sleep_Hours_Per_Night", [0.5, 1.0, 1.5, 2.0], "Sleep",
             "Sleep {new:g}h per night instead of {old:g}h"),
            ("avg_daily_usage_hours", "Avg_Daily_Usage_Hours", [-0.5, -1.0, -2.0, -3.0], "Screen time",
             "Cut daily screen time from {old:g}h to {new:g}h"),
            ("daily_unlocks", "Daily_Unlocks", [-20, -40, -60, -80], "Phone unlocks",
             "Reduce phone unlocks from {old:g} to {new:g} per day"),
            ("physical_activity_hours", "Physical_Activity_Hours", [0.5, 1.0, 1.5], "Physical activity",
             "Raise physical activity from {old:g}h to {new:g}h per day"),
        ]
        for key, col, steps, label, tpl in levers:
            for step in steps:
                new = round(clamp(col, rec[key] + step), 2)
                if new != rec[key]:
                    cands.append((key, label, new, tpl))
        idx = STRESS_ORDER.index(rec["stress_level"])
        for lower in range(idx - 1, -1, -1):
            cands.append(("stress_level", "Stress", STRESS_ORDER[lower],
                          "Move perceived stress from {old} to {new} (e.g. via study breaks, support, workload planning)"))
        if not cands:
            return []

        variants = [dict(rec, **{k: n}) for k, _, n, _ in cands]
        new_scores = self.score_only(variants)
        best: dict[str, dict] = {}
        for (key, label, new, tpl), s in zip(cands, new_scores):
            gain = float(s) - current
            if gain >= MIN_RECOMMENDATION_GAIN and (key not in best or gain > best[key]["expected_gain"]):
                best[key] = {
                    "feature": key,
                    "label": label,
                    "current_value": rec[key],
                    "suggested_value": new,
                    "predicted_score_after": round(float(s), 2),
                    "expected_gain": round(gain, 2),
                    "text": f"{tpl.format(old=rec[key], new=new)}: model-estimated +{gain:.2f} points "
                            f"(predicted {float(s):.2f}). This reflects patterns in survey data, not a guaranteed effect.",
                }
        return sorted(best.values(), key=lambda d: -d["expected_gain"])[:4]
