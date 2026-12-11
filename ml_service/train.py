"""
Train and evaluate the MindSignal RandomForestRegressor.

    python train.py                       # uses data/Student_Social_Media_And_Mental_Health_Impact.csv
    python train.py --data path/to.csv --n-iter 15

Everything written to artifacts/metrics.json is computed here from the real data.
Nothing is hard-coded. The hold-out test set is never used for tuning.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from scipy import stats
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import RandomizedSearchCV, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline

from features import (
    NUMERIC_FEATURES,
    ONEHOT_FEATURES,
    RAW_FEATURES,
    REQUIRED_COLUMNS,
    STRESS_COLUMN,
    STRESS_ORDER,
    TARGET,
    build_preprocessor,
)

HERE = Path(__file__).resolve().parent
DEFAULT_DATA = HERE / "data" / "Student_Social_Media_And_Mental_Health_Impact.csv"
DEFAULT_OUT = HERE / "artifacts"


def log(msg: str) -> None:
    print(msg, flush=True)


# --------------------------------------------------------------------------- data
def load_and_validate(path: Path) -> tuple[pd.DataFrame, dict]:
    if not path.exists():
        sys.exit(
            f"ERROR: dataset not found at {path}\n"
            "Place Student_Social_Media_And_Mental_Health_Impact.csv in ml_service/data/ "
            "or pass --data. Training will not proceed with missing or generated data."
        )
    raw = pd.read_csv(path)
    report: dict = {"file": path.name, "rows_raw": int(len(raw)), "issues": []}

    missing_cols = [c for c in REQUIRED_COLUMNS if c not in raw.columns]
    if missing_cols:
        sys.exit(f"ERROR: dataset is missing required columns: {missing_cols}")

    df = raw[REQUIRED_COLUMNS].copy()
    for c in NUMERIC_FEATURES + [TARGET]:
        df[c] = pd.to_numeric(df[c], errors="coerce")

    report["missing_cells"] = int(df.isna().sum().sum())
    before = len(df)
    df = df.dropna()
    report["rows_dropped_missing"] = before - len(df)

    before = len(df)
    df = df.drop_duplicates()
    report["rows_dropped_duplicate"] = before - len(df)

    # Physically impossible values: negative hours/counts, scores outside 0-10, unknown stress labels
    invalid = (
        (df[["Avg_Daily_Usage_Hours", "Daily_Unlocks", "Study_Hours",
             "Physical_Activity_Hours", "Sleep_Hours_Per_Night", "Age"]] < 0).any(axis=1)
        | (df[TARGET] < 0) | (df[TARGET] > 10)
        | (~df[STRESS_COLUMN].isin(STRESS_ORDER))
        | (df[["Avg_Daily_Usage_Hours", "Study_Hours", "Physical_Activity_Hours",
               "Sleep_Hours_Per_Night"]] > 24).any(axis=1)
    )
    report["rows_dropped_invalid"] = int(invalid.sum())
    if invalid.any():
        report["issues"].append(
            f"{int(invalid.sum())} rows with impossible values (e.g. negative hours) were removed."
        )
        df = df[~invalid]
    if report["rows_dropped_duplicate"]:
        report["issues"].append(f"{report['rows_dropped_duplicate']} exact duplicate rows were removed.")

    df = df.reset_index(drop=True)
    report["rows_clean"] = int(len(df))
    report["columns"] = list(raw.columns)
    report["target"] = TARGET
    report["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
    if len(df) < 500:
        sys.exit(f"ERROR: only {len(df)} valid rows - not enough to train a reliable model.")
    return df, report


def summarize_dataset(df: pd.DataFrame) -> dict:
    y = df[TARGET]
    stress_rank = df[STRESS_COLUMN].map({s: i for i, s in enumerate(STRESS_ORDER)})
    corr = []
    for col in NUMERIC_FEATURES:
        r, p = stats.pearsonr(df[col], y)
        corr.append({"feature": col, "r": float(r), "p_value": float(p)})
    r, p = stats.pearsonr(stress_rank, y)
    corr.append({"feature": "Stress_Level (ordinal 0-3)", "r": float(r), "p_value": float(p)})
    pairs = []
    for a, b in [("Avg_Daily_Usage_Hours", "Daily_Unlocks"), ("Avg_Daily_Usage_Hours", "Sleep_Hours_Per_Night")]:
        r, p = stats.pearsonr(df[a], df[b])
        pairs.append({"feature1": a, "feature2": b, "r": float(r), "p_value": float(p)})
    return {
        "total_records": int(len(df)),
        "target": {
            "name": TARGET,
            "mean": float(y.mean()), "median": float(y.median()), "std": float(y.std()),
            "min": float(y.min()), "max": float(y.max()),
        },
        "countries_distinct": int(df["Country"].nunique()),
        "top_countries": {k: int(v) for k, v in df["Country"].value_counts().head(10).items()},
        "platform_counts": {k: int(v) for k, v in df["Most_Used_Platform"].value_counts().items()},
        "stress_distribution": {k: int(df[STRESS_COLUMN].eq(k).sum()) for k in reversed(STRESS_ORDER)},
        "academic_distribution": {k: int(v) for k, v in df["Academic_Level"].value_counts().items()},
        "gender_distribution": {k: int(v) for k, v in df["Gender"].value_counts().items()},
        "purpose_distribution": {k: int(v) for k, v in df["Purpose_Of_Use"].value_counts().items()},
        "mean_score_by_stress": {k: float(y[df[STRESS_COLUMN] == k].mean()) for k in STRESS_ORDER},
        "correlations_with_target": corr,
        "feature_pair_correlations": pairs,
    }


# ------------------------------------------------------------------------ metrics
def regression_metrics(y_true, y_pred) -> dict:
    return {
        "r2": float(r2_score(y_true, y_pred)),
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_true, y_pred))),
    }


def make_pipeline(model) -> Pipeline:
    return Pipeline([("prep", build_preprocessor()), ("model", model)])


# --------------------------------------------------------------------------- main
def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", type=Path, default=DEFAULT_DATA)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--test-size", type=float, default=0.2)
    ap.add_argument("--cv", type=int, default=5)
    ap.add_argument("--n-iter", type=int, default=15, help="random-search candidates")
    args = ap.parse_args()
    t0 = time.time()

    log(f"[1/6] Loading and verifying dataset: {args.data}")
    df, validation = load_and_validate(args.data)
    log(f"      raw rows={validation['rows_raw']}  missing cells={validation['missing_cells']}  "
        f"duplicates removed={validation['rows_dropped_duplicate']}  invalid removed={validation['rows_dropped_invalid']}  "
        f"clean rows={validation['rows_clean']}")
    dataset_summary = summarize_dataset(df)

    X, y = df[RAW_FEATURES], df[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=args.test_size, random_state=args.seed
    )
    log(f"[2/6] Split: train={len(X_train)}  held-out test={len(X_test)} (test set untouched until final evaluation)")

    # Baselines, scored on the same held-out test set
    baselines = {}
    for name, est in [("mean_predictor", DummyRegressor(strategy="mean")),
                      ("linear_regression", LinearRegression())]:
        pipe = make_pipeline(est).fit(X_train, y_train)
        baselines[name] = regression_metrics(y_test, pipe.predict(X_test))
    log(f"[3/6] Baselines on test: mean-predictor R2={baselines['mean_predictor']['r2']:.3f}, "
        f"linear regression R2={baselines['linear_regression']['r2']:.3f}")

    log(f"[4/6] Tuning RandomForestRegressor: {args.n_iter} candidates x {args.cv}-fold CV on the training set only")
    param_dist = {
        "model__n_estimators": [200, 300, 400],
        "model__max_depth": [None, 8, 12, 16],
        "model__min_samples_leaf": [1, 2, 3, 5, 8],
        "model__min_samples_split": [2, 5, 10],
        "model__max_features": [1.0, 0.7, 0.5, "sqrt"],
    }
    search = RandomizedSearchCV(
        make_pipeline(RandomForestRegressor(random_state=args.seed, n_jobs=1)),
        param_distributions=param_dist,
        n_iter=args.n_iter, cv=args.cv, scoring="r2",
        random_state=args.seed, n_jobs=-1, refit=True,
    )
    search.fit(X_train, y_train)
    best = search.best_estimator_
    best_params = {k.replace("model__", ""): v for k, v in search.best_params_.items()}
    best_idx = search.best_index_
    cv_mean = float(search.cv_results_["mean_test_score"][best_idx])
    cv_std = float(search.cv_results_["std_test_score"][best_idx])
    log(f"      best params={best_params}  CV R2={cv_mean:.4f} +/- {cv_std:.4f}")

    log("[5/6] Final evaluation on held-out test set")
    test_pred = best.predict(X_test)
    train_pred = best.predict(X_train)
    test_metrics = regression_metrics(y_test, test_pred)
    train_metrics = regression_metrics(y_train, train_pred)
    log(f"      TEST   R2={test_metrics['r2']:.4f}  MAE={test_metrics['mae']:.4f}  RMSE={test_metrics['rmse']:.4f}")
    log(f"      (train R2={train_metrics['r2']:.4f}  MAE={train_metrics['mae']:.4f}  RMSE={train_metrics['rmse']:.4f})")

    # Error band: 90% quantile of out-of-fold absolute residuals on TRAIN, then checked on TEST
    oof = cross_val_predict(best, X_train, y_train, cv=args.cv, n_jobs=-1)
    halfwidth = float(np.quantile(np.abs(y_train.values - oof), 0.90))
    coverage = float(np.mean(np.abs(y_test.values - test_pred) <= halfwidth))
    log(f"      90% error band = +/-{halfwidth:.3f} points; observed test coverage = {coverage:.1%}")

    log("[6/6] Permutation importance on held-out test set + saving artifacts")
    perm = permutation_importance(best, X_test, y_test, n_repeats=10, random_state=args.seed,
                                  scoring="r2", n_jobs=1)
    importance = sorted(
        [{"feature": f, "importance_mean": float(m), "importance_std": float(s)}
         for f, m, s in zip(RAW_FEATURES, perm.importances_mean, perm.importances_std)],
        key=lambda d: -d["importance_mean"],
    )

    feature_ranges = {
        c: {"min": float(df[c].min()), "max": float(df[c].max()),
            "p01": float(df[c].quantile(0.01)), "p99": float(df[c].quantile(0.99)),
            "mean": float(df[c].mean())}
        for c in NUMERIC_FEATURES
    }
    categories = {c: sorted(df[c].unique().tolist()) for c in ONEHOT_FEATURES}
    country_counts = df["Country"].value_counts()
    trained_at = datetime.now(timezone.utc)
    version = f"rf-{trained_at:%Y%m%d-%H%M%S}-{validation['sha256'][:8]}"

    metrics = {
        "model_version": version,
        "algorithm": "RandomForestRegressor (scikit-learn Pipeline)",
        "trained_at": trained_at.isoformat(),
        "sklearn_version": sklearn.__version__,
        "random_state": args.seed,
        "split": {"train_rows": int(len(X_train)), "test_rows": int(len(X_test)), "test_size": args.test_size},
        "hyperparameters": best_params,
        "tuning": {"method": "RandomizedSearchCV", "n_iter": args.n_iter, "cv_folds": args.cv,
                   "scoring": "r2", "cv_r2_mean": cv_mean, "cv_r2_std": cv_std},
        "test_metrics": test_metrics,
        "train_metrics": train_metrics,
        "baselines_on_test": baselines,
        "error_band": {"level": 0.90, "halfwidth": halfwidth, "observed_test_coverage": coverage,
                       "method": "90th percentile of out-of-fold absolute residuals on the training set"},
        "permutation_importance_test": importance,
        "data_validation": validation,
        "dataset_summary": dataset_summary,
        "serving_metadata": {
            "target_min": float(y.min()), "target_max": float(y.max()),
            "feature_ranges": feature_ranges,
            "known_categories": categories,
            "known_countries": sorted(country_counts.index.tolist()),
            "frequent_countries": sorted(country_counts[country_counts >= 30].index.tolist()),
        },
        "training_seconds": round(time.time() - t0, 1),
    }

    args.out.mkdir(parents=True, exist_ok=True)
    joblib.dump(best, args.out / "model.joblib", compress=3)
    (args.out / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    log(f"\nSaved {args.out / 'model.joblib'} and metrics.json  (model_version={version}, {metrics['training_seconds']}s)")


if __name__ == "__main__":
    main()
