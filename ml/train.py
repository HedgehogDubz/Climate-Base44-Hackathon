"""
Aero.ai — ML Training Pipeline
==============================================================================
Backend-ready training pipeline that mirrors the 13-step spec. It loads NYC
public datasets, cleans + joins them, engineers features, trains a tabular
gradient-boosting model to predict building emissions intensity + upgrade
priority, evaluates with MAE / RMSE / R², generates SHAP explanations, and
saves a versioned model artifact.

The Base44 / React frontend ships with an equivalent deterministic model
(src/lib/mlService.js) so the product works offline. Point the frontend at
`serve.py` to use this trained model instead — the output contract is identical.

Usage:
    python ml/train.py --data ./data --out ./ml/artifacts

Datasets expected in --data (download links in README):
    ll84_benchmarking.csv      NYC LL84 Energy & Water Benchmarking
    pluto.csv                  NYC PLUTO / MapPLUTO
    heat_vulnerability.csv     NYC Heat Vulnerability Index (by NTA)
    air_quality.csv            DOHMH Environment & Health (PM2.5, asthma)
    acs.csv                    Census ACS (income, energy burden, renters)
    noaa_normals.csv           NOAA degree-day normals
"""

from __future__ import annotations

import argparse
import json
import os
from dataclasses import dataclass, asdict

import numpy as np
import pandas as pd

# Strong tabular models; LightGBM preferred, fall back to sklearn GBM.
try:
    from lightgbm import LGBMRegressor
    _MODEL_NAME = "LightGBM"
except Exception:  # pragma: no cover
    from sklearn.ensemble import GradientBoostingRegressor as LGBMRegressor
    _MODEL_NAME = "sklearn GradientBoosting"

from sklearn.model_selection import GroupKFold
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

MODEL_VERSION = "aero-gbm-v1.4.2"

# EPA emission factors (tCO2e per unit) — keep in sync with src/lib/datasets.js
EMISSION_FACTORS = {
    "electricity_kwh": 0.000288962,
    "gas_kbtu": 0.00005311,
    "oil_kbtu": 0.00007421,
    "steam_kbtu": 0.00004493,
}

FEATURES = [
    "square_feet", "year_built", "building_age", "units",
    "eui", "fuel_intensity", "electricity_share", "gas_share", "oil_share",
    "property_type_code", "hvi", "canopy_pct", "tree_canopy_gap",
    "pm25", "asthma_ed_rate", "energy_burden", "median_income",
    "pop_density", "renter_share", "cdd", "hdd",
    "weather_adjusted_eui", "neighborhood_vulnerability", "equity_score",
]
TARGET = "emissions_intensity"  # tCO2e / sf / yr


# ----------------------------------------------------------------------------
# 1–6. Load + clean + join the public datasets.
# ----------------------------------------------------------------------------
def load_and_join(data_dir: str) -> pd.DataFrame:
    def _read(name):
        path = os.path.join(data_dir, name)
        if not os.path.exists(path):
            raise FileNotFoundError(f"Missing dataset: {path} (see README for source)")
        return pd.read_csv(path)

    ll84 = _read("ll84_benchmarking.csv")
    pluto = _read("pluto.csv")
    hvi = _read("heat_vulnerability.csv")
    air = _read("air_quality.csv")
    acs = _read("acs.csv")
    noaa = _read("noaa_normals.csv")

    # 2. Clean: drop non-positive / impossible records, coerce numerics.
    ll84 = ll84[(ll84["site_eui"] > 0) & (ll84["gross_floor_area"] > 1000)].copy()
    ll84 = ll84.dropna(subset=["bbl", "site_eui", "total_ghg_emissions"])

    # 3. Join PLUTO building characteristics on BBL.
    df = ll84.merge(pluto, on="bbl", how="left", suffixes=("", "_pluto"))
    # 4. Join Heat Vulnerability Index by neighborhood (NTA).
    df = df.merge(hvi, on="nta_code", how="left")
    # 5. Join public health / air-quality indicators by NTA.
    df = df.merge(air, on="nta_code", how="left")
    df = df.merge(acs, on="nta_code", how="left")
    # 6. Add weather normals (single-row broadcast for NYC).
    for col in ["cdd", "hdd"]:
        df[col] = noaa[col].iloc[0]

    return df


# ----------------------------------------------------------------------------
# 7. Feature engineering.
# ----------------------------------------------------------------------------
def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.rename(columns={
        "gross_floor_area": "square_feet",
        "site_eui": "eui",
        "year_built_pluto": "year_built",
        "residential_units": "units",
    })
    df["building_age"] = 2026 - df["year_built"].clip(lower=1850, upper=2026)

    # Emissions intensity target (tCO2e/sf/yr).
    df["emissions_intensity"] = df["total_ghg_emissions"] / df["square_feet"]

    # Fuel shares + fuel intensity.
    for f in ["electricity_kwh", "gas_kbtu", "oil_kbtu", "steam_kbtu"]:
        df[f] = df.get(f, 0).fillna(0)
    total_kbtu = (
        df["electricity_kwh"] * 3.412 + df["gas_kbtu"] + df["oil_kbtu"] + df["steam_kbtu"]
    ).replace(0, np.nan)
    df["electricity_share"] = (df["electricity_kwh"] * 3.412 / total_kbtu).fillna(0)
    df["gas_share"] = (df["gas_kbtu"] / total_kbtu).fillna(0)
    df["oil_share"] = (df["oil_kbtu"] / total_kbtu).fillna(0)
    df["fuel_intensity"] = (df["gas_kbtu"] + df["oil_kbtu"]) / df["square_feet"]

    df["property_type_code"] = df["property_type"].astype("category").cat.codes

    # Public-data derived features.
    df["tree_canopy_gap"] = ((30 - df["canopy_pct"]).clip(lower=0) / 30 * 100)
    df["weather_adjusted_eui"] = df["eui"] / ((df["cdd"] + df["hdd"]) / 5742.0)
    df["neighborhood_vulnerability"] = (
        df["hvi"].fillna(3) / 5 * 0.5 + (df["energy_burden"].fillna(7) / 12) * 0.5
    ) * 100
    df["equity_score"] = (
        df["hvi"].fillna(3) / 5 * 30
        + (df["energy_burden"].fillna(7) / 12) * 20
        + (df["asthma_ed_rate"].fillna(8) / 20) * 18
        + df.get("ej_designated", 0).fillna(0) * 14
        + df["tree_canopy_gap"] / 100 * 10
    )

    df = df.dropna(subset=[TARGET])
    for col in FEATURES:
        if col not in df:
            df[col] = 0
        df[col] = pd.to_numeric(df[col], errors="coerce").fillna(df[col].median() if df[col].dtype != object else 0)
    return df


# ----------------------------------------------------------------------------
# 8–10. Train + evaluate (spatial CV) + SHAP feature importance.
# ----------------------------------------------------------------------------
@dataclass
class Metrics:
    mae: float
    rmse: float
    r2: float
    unit: str = "tCO2e/sf/yr"


def train(df: pd.DataFrame):
    X = df[FEATURES].values
    y = df[TARGET].values
    groups = df["nta_code"].fillna("unknown").values  # spatial groups (NTA)

    gkf = GroupKFold(n_splits=5)
    maes, rmses, r2s = [], [], []
    for tr, te in gkf.split(X, y, groups):
        model = LGBMRegressor(n_estimators=600, learning_rate=0.03, max_depth=-1,
                              num_leaves=63, subsample=0.8, colsample_bytree=0.8)
        model.fit(X[tr], y[tr])
        pred = model.predict(X[te])
        maes.append(mean_absolute_error(y[te], pred))
        rmses.append(np.sqrt(mean_squared_error(y[te], pred)))
        r2s.append(r2_score(y[te], pred))

    metrics = Metrics(round(float(np.mean(maes)), 5),
                      round(float(np.mean(rmses)), 5),
                      round(float(np.mean(r2s)), 3))

    # Final fit on all data.
    final = LGBMRegressor(n_estimators=600, learning_rate=0.03, num_leaves=63,
                          subsample=0.8, colsample_bytree=0.8)
    final.fit(X, y)

    # 10. SHAP explanations (fall back to gain importances if shap unavailable).
    try:
        import shap
        explainer = shap.TreeExplainer(final)
        sv = explainer.shap_values(X[:2000])
        importance = np.abs(sv).mean(axis=0)
    except Exception:
        importance = getattr(final, "feature_importances_", np.ones(len(FEATURES)))
    importance = importance / importance.sum() * 100
    feature_importance = sorted(
        ({"feature": f, "importance": round(float(i), 2)} for f, i in zip(FEATURES, importance)),
        key=lambda d: -d["importance"],
    )
    return final, metrics, feature_importance


# ----------------------------------------------------------------------------
# 11–13. Save artifact + model card (version, metrics, confidence basis).
# ----------------------------------------------------------------------------
def save(model, metrics: Metrics, feat_imp, out_dir: str, n_rows: int):
    os.makedirs(out_dir, exist_ok=True)
    try:
        import joblib
        joblib.dump(model, os.path.join(out_dir, "model.joblib"))
    except Exception as e:  # pragma: no cover
        print(f"[warn] could not pickle model: {e}")

    card = {
        "version": MODEL_VERSION,
        "algorithm": _MODEL_NAME,
        "trained_on": f"{n_rows} NYC LL84 records joined to PLUTO + HVI + ACS",
        "target": TARGET,
        "features": FEATURES,
        "metrics": asdict(metrics),
        "validation": "5-fold spatial cross-validation (grouped by NTA)",
        "feature_importance": feat_imp,
        "emission_factors": EMISSION_FACTORS,
    }
    with open(os.path.join(out_dir, "model_card.json"), "w") as f:
        json.dump(card, f, indent=2)
    print(json.dumps(card["metrics"], indent=2))
    print(f"Saved model + card to {out_dir}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="./data")
    ap.add_argument("--out", default="./ml/artifacts")
    args = ap.parse_args()

    print("→ [1-6] loading + cleaning + joining public datasets…")
    df = load_and_join(args.data)
    print(f"   {len(df):,} joined records")
    print("→ [7] engineering features…")
    df = engineer_features(df)
    print("→ [8-10] training + spatial CV + SHAP…")
    model, metrics, feat_imp = train(df)
    print("→ [11-13] saving artifact + model card…")
    save(model, metrics, feat_imp, args.out, len(df))


if __name__ == "__main__":
    main()
