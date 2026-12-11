"""
MindSignal ML service (FastAPI).

Serves predictions from the trained RandomForestRegressor. Express (server.ts) calls this
over HTTP; the browser never talks to it directly.

    uvicorn main:app --host 127.0.0.1 --port 8000
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, field_validator

from predictor import ModelNotReady, Predictor

log = logging.getLogger("mindsignal.ml")


class StudentInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    age: int = Field(..., ge=10, le=100)
    gender: Literal["Male", "Female", "Other"]
    country: str = Field(..., min_length=1, max_length=60)
    academic_level: Literal["Undergraduate", "Graduate", "High School"]
    most_used_platform: Literal[
        "Facebook", "LinkedIn", "Instagram", "Snapchat", "Twitter", "YouTube",
        "TikTok", "LINE", "KakaoTalk", "VKontakte", "WhatsApp", "WeChat",
    ]
    purpose_of_use: Literal["Networking", "Education", "Entertainment", "News"]
    avg_daily_usage_hours: float = Field(..., ge=0, le=24, allow_inf_nan=False)
    daily_unlocks: int = Field(..., ge=0, le=1000)
    study_hours: float = Field(..., ge=0, le=24, allow_inf_nan=False)
    physical_activity_hours: float = Field(..., ge=0, le=24, allow_inf_nan=False)
    sleep_hours_per_night: float = Field(..., ge=0, le=24, allow_inf_nan=False)
    stress_level: Literal["Low", "Medium", "High", "Very High"]

    @field_validator("country")
    @classmethod
    def _country_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("country must not be blank")
        return v


class BatchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    items: list[StudentInput] = Field(..., min_length=1, max_length=100)


state: dict[str, Predictor | None | str] = {"predictor": None, "error": None}


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        state["predictor"] = Predictor()
        log.info("Loaded model %s", state["predictor"].version)  # type: ignore[union-attr]
    except ModelNotReady as exc:
        state["error"] = str(exc)
        log.error(str(exc))
    yield


app = FastAPI(
    title="MindSignal ML Service",
    description="Random Forest wellness-score predictions with SHAP explanations.",
    version="3.0.0",
    lifespan=lifespan,
)


def get_predictor() -> Predictor:
    p = state["predictor"]
    if p is None:
        raise HTTPException(status_code=503, detail=state["error"] or "Model not loaded")
    return p  # type: ignore[return-value]


@app.get("/health")
def health():
    p = state["predictor"]
    return {
        "status": "healthy" if p else "degraded",
        "model_loaded": p is not None,
        "model_version": p.version if p else None,
        "detail": None if p else state["error"],
    }


@app.get("/model/info")
def model_info():
    m = get_predictor().metrics
    # everything except the bulky dataset summary
    return {k: v for k, v in m.items() if k not in ("dataset_summary", "serving_metadata")}


@app.get("/dataset/summary")
def dataset_summary():
    m = get_predictor().metrics
    return {"validation": m["data_validation"], "summary": m["dataset_summary"]}


@app.post("/predict")
def predict(data: StudentInput, explain: bool = Query(True)):
    p = get_predictor()
    try:
        return p.predict([data.model_dump()], explain=explain)[0]
    except Exception:  # pragma: no cover
        log.exception("prediction failed")
        raise HTTPException(status_code=500, detail="Prediction failed")


@app.post("/predict/batch")
def predict_batch(req: BatchRequest, explain: bool = Query(False)):
    p = get_predictor()
    try:
        return {"predictions": p.predict([i.model_dump() for i in req.items], explain=explain)}
    except Exception:  # pragma: no cover
        log.exception("batch prediction failed")
        raise HTTPException(status_code=500, detail="Prediction failed")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
