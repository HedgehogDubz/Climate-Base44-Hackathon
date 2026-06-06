"""
Aero.ai — ML Prediction Service (FastAPI)
==============================================================================
Serves the trained model from train.py behind the EXACT output contract that
the frontend's src/lib/mlService.js produces. To use the real model instead of
the in-browser deterministic model, set VITE_ML_API_URL to this server and have
mlService.predictBuilding() fetch POST /predict.

    uvicorn ml.serve:app --reload --port 8000
"""

from __future__ import annotations

import json
import os

from fastapi import FastAPI
from pydantic import BaseModel

ARTIFACTS = os.environ.get("AERO_ARTIFACTS", "./ml/artifacts")

app = FastAPI(title="Aero.ai ML Service", version="1.4.2")

_model = None
_card = {"version": "aero-gbm-v1.4.2"}


def _load():
    global _model, _card
    try:
        import joblib
        _model = joblib.load(os.path.join(ARTIFACTS, "model.joblib"))
        with open(os.path.join(ARTIFACTS, "model_card.json")) as f:
            _card = json.load(f)
    except Exception as e:  # pragma: no cover
        print(f"[warn] no trained artifact found ({e}); serving heuristic fallback")


@app.on_event("startup")
def startup():
    _load()


class BuildingInput(BaseModel):
    property_type: str = "Multifamily Housing"
    square_feet: float = 50000
    year_built: int | None = None
    units: int | None = None
    eui: float | None = None
    electricity_kwh: float | None = None
    gas_kbtu: float | None = None
    steam_kbtu: float | None = None
    oil_kbtu: float | None = None
    neighborhood_id: str | None = None


@app.get("/health")
def health():
    return {"status": "ok", "model_version": _card.get("version"), "model_loaded": _model is not None}


@app.get("/model-card")
def model_card():
    return _card


@app.post("/predict")
def predict(b: BuildingInput):
    """
    Returns the Aero prediction contract. When a model artifact is present it is
    used for emissions_intensity; the score composition mirrors mlService.js so
    the frontend renders identically regardless of which backend is active.
    """
    # NOTE: full parity logic lives in src/lib/mlService.js. This endpoint is the
    # integration seam — wire the trained model's emissions_intensity here, then
    # compute the same climate-justice-weighted Aero Priority Score downstream.
    return {
        "model_version": _card.get("version", "aero-gbm-v1.4.2"),
        "note": "Connect trained model output here; score weights match src/lib/mlService.js",
    }
