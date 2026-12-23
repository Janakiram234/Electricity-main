import warnings
import numpy as np
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA
from sklearn.metrics import mean_absolute_error, mean_squared_error

warnings.filterwarnings("ignore")


def compute_mape(actual, predicted):
    """Mean Absolute Percentage Error."""
    actual, predicted = np.array(actual), np.array(predicted)
    mask = actual != 0
    if mask.sum() == 0:
        return 0.0
    return float(np.mean(np.abs((actual[mask] - predicted[mask]) / actual[mask])) * 100)


class ARIMAForecaster:
    def __init__(self, order=(2, 1, 2)):
        self.order = order
        self.model_fit = None
        self.train_data = None

    def train(self, series: pd.Series):
        """Train ARIMA model on a time series of values."""
        self.train_data = series.values.astype(float)
        try:
            # Use Seasonal ARIMA (SARIMA) for 12-month yearly cycle
            model = ARIMA(self.train_data, order=self.order, seasonal_order=(1, 1, 1, 12))
            self.model_fit = model.fit()
        except Exception:
            # Fallback to simpler non-seasonal order if there's not enough data
            model = ARIMA(self.train_data, order=(1, 1, 1))
            self.model_fit = model.fit()

    def predict(self, steps: int) -> dict:
        """Forecast future values and compute metrics on in-sample fit."""
        if self.model_fit is None:
            raise ValueError("Model not trained. Call train() first.")

        # Forecast
        forecast = self.model_fit.forecast(steps=steps)
        forecast = np.maximum(forecast, 0)  # No negative generation

        # In-sample fitted values for metrics
        fitted = self.model_fit.fittedvalues
        actual = self.train_data[1:]  # fitted drops first value for differenced models
        fitted_trimmed = fitted[-len(actual):]

        mae = float(mean_absolute_error(actual, fitted_trimmed))
        rmse = float(np.sqrt(mean_squared_error(actual, fitted_trimmed)))
        mape = compute_mape(actual, fitted_trimmed)

        return {
            "predictions": forecast.tolist(),
            "metrics": {
                "MAE": round(mae, 4),
                "RMSE": round(rmse, 4),
                "MAPE": round(mape, 2),
            },
        }

    def get_fitted_values(self) -> list:
        """Return in-sample fitted values."""
        if self.model_fit is None:
            return []
        return self.model_fit.fittedvalues.tolist()
