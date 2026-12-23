from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import pandas as pd
import numpy as np

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from data_processor import get_available_states, get_generation_data, get_season_filtered_data
from models.arima_model import ARIMAForecaster
from models.lstm_model import LSTMForecaster

router = APIRouter(prefix="/api", tags=["Forecast"])

# Horizon mapping: UI label → number of monthly steps
HORIZON_MAP = {
    "next_hour": 1,
    "next_day": 1,
    "next_7_days": 3,
    "next_month": 1,
    "next_3_months": 3,
    "next_6_months": 6,
    "next_year": 12,
}

# In-memory cache for trained models
_model_cache = {}


class ForecastRequest(BaseModel):
    state: str
    horizon: str = "next_month"
    season: Optional[str] = "All"


@router.get("/states")
def list_states():
    """Return all available states."""
    states = get_available_states()
    return {"states": states}


@router.get("/historical")
def get_historical(state: str, season: str = "All"):
    """Return historical generation data for a state."""
    try:
        df = get_season_filtered_data(state, season)
        if df.empty:
            raise HTTPException(status_code=404, detail=f"No data found for state: {state}")

        return {
            "state": state,
            "season": season,
            "data": [
                {
                    "date": row["Date"].strftime("%Y-%m-%d"),
                    "value": round(row["Value"], 2),
                    "season": row["Season"],
                    "month": int(row["Month"]),
                    "year": int(row["Year"]),
                }
                for _, row in df.iterrows()
            ],
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _ensure_trained(state: str, season: str):
    """Auto-train models if not already cached. Returns cache entry."""
    cache_key = f"{state}_{season}"
    if cache_key in _model_cache:
        return _model_cache[cache_key]

    df = get_season_filtered_data(state, season)
    if df.empty or len(df) < 12:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough data for state '{state}'. Need at least 12 data points.",
        )

    values = df["Value"].values

    # Train ARIMA
    arima = ARIMAForecaster(order=(2, 1, 2))
    arima.train(pd.Series(values))

    # Train LSTM
    lstm = LSTMForecaster(window_size=6, epochs=80, batch_size=8)
    lstm.train(values)

    # Cache
    _model_cache[cache_key] = {
        "arima": arima,
        "lstm": lstm,
        "dates": df["Date"].tolist(),
        "values": values.tolist(),
    }
    return _model_cache[cache_key]


@router.post("/forecast")
def forecast(req: ForecastRequest):
    """
    Fusion forecast: auto-trains if needed, runs both ARIMA and LSTM,
    then blends them with an adaptive weighted average for higher accuracy.
    """
    try:
        cached = _ensure_trained(req.state, req.season)
        steps = HORIZON_MAP.get(req.horizon, 1)

        # Run both models
        arima_result = cached["arima"].predict(steps)
        lstm_result = cached["lstm"].predict(steps)

        arima_preds = np.array(arima_result["predictions"])
        lstm_preds = np.array(lstm_result["predictions"])

        # Adaptive weighting based on in-sample MAE (lower error → higher weight)
        arima_mae = arima_result["metrics"]["MAE"]
        lstm_mae = lstm_result["metrics"]["MAE"]

        # Inverse MAE weighting (bounded to prevent LSTM overfitting dominance)
        total_inv = (1.0 / max(arima_mae, 0.01)) + (1.0 / max(lstm_mae, 0.01))
        raw_arima_w = (1.0 / max(arima_mae, 0.01)) / total_inv
        arima_weight = max(0.35, min(0.65, raw_arima_w))
        lstm_weight = 1.0 - arima_weight

        # Fusion prediction
        fusion_preds = arima_weight * arima_preds + lstm_weight * lstm_preds

        # Fusion metrics (weighted average of individual metrics)
        fusion_metrics = {
            "MAE": round(arima_weight * arima_mae + lstm_weight * lstm_mae, 4),
            "RMSE": round(
                arima_weight * arima_result["metrics"]["RMSE"]
                + lstm_weight * lstm_result["metrics"]["RMSE"],
                4,
            ),
            "MAPE": round(
                arima_weight * arima_result["metrics"]["MAPE"]
                + lstm_weight * lstm_result["metrics"]["MAPE"],
                2,
            ),
        }

        # Generate future dates
        last_date = cached["dates"][-1]
        future_dates = pd.date_range(start=last_date, periods=steps + 1, freq="MS")[1:]

        return {
            "state": req.state,
            "horizon": req.horizon,
            "steps": steps,
            "forecast_dates": [d.strftime("%Y-%m-%d") for d in future_dates],
            "fusion": {
                "predictions": fusion_preds.tolist(),
                "metrics": fusion_metrics,
                "weights": {
                    "arima": round(arima_weight, 3),
                    "lstm": round(lstm_weight, 3),
                },
            },
            "arima": arima_result,
            "lstm": lstm_result,
            "data_points": len(cached["values"]),
            "date_range": {
                "start": cached["dates"][0].strftime("%Y-%m-%d"),
                "end": cached["dates"][-1].strftime("%Y-%m-%d"),
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/metrics")
def get_metrics(state: str, season: str = "All"):
    """Return cached model metrics."""
    try:
        cached = _ensure_trained(state, season)
        arima_result = cached["arima"].predict(1)
        lstm_result = cached["lstm"].predict(1)

        arima_mae = arima_result["metrics"]["MAE"]
        lstm_mae = lstm_result["metrics"]["MAE"]
        # Inverse MAE weighting (bounded)
        total_inv = (1.0 / max(arima_mae, 0.01)) + (1.0 / max(lstm_mae, 0.01))
        raw_arima_w = (1.0 / max(arima_mae, 0.01)) / total_inv
        arima_w = max(0.35, min(0.65, raw_arima_w))
        lstm_w = 1.0 - arima_w

        return {
            "state": state,
            "fusion_metrics": {
                "MAE": round(arima_w * arima_mae + lstm_w * lstm_mae, 4),
                "RMSE": round(
                    arima_w * arima_result["metrics"]["RMSE"]
                    + lstm_w * lstm_result["metrics"]["RMSE"],
                    4,
                ),
                "MAPE": round(
                    arima_w * arima_result["metrics"]["MAPE"]
                    + lstm_w * lstm_result["metrics"]["MAPE"],
                    2,
                ),
            },
            "weights": {"arima": round(arima_w, 3), "lstm": round(lstm_w, 3)},
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
