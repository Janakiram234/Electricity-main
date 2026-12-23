import numpy as np
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error

# Suppress TF warnings
import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

import tensorflow as tf
tf.get_logger().setLevel("ERROR")

from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Dropout
from tensorflow.keras.callbacks import EarlyStopping


def compute_mape(actual, predicted):
    """Mean Absolute Percentage Error."""
    actual, predicted = np.array(actual), np.array(predicted)
    mask = actual != 0
    if mask.sum() == 0:
        return 0.0
    return float(np.mean(np.abs((actual[mask] - predicted[mask]) / actual[mask])) * 100)


class LSTMForecaster:
    def __init__(self, window_size: int = 12, epochs: int = 150, batch_size: int = 8):
        self.window_size = window_size
        self.epochs = epochs
        self.batch_size = batch_size
        self.model = None
        self.scaler = MinMaxScaler(feature_range=(0, 1))
        self.train_scaled = None
        self.train_raw = None

    def _build_model(self):
        """Build deeper LSTM architecture for better long-range forecasting."""
        model = Sequential([
            LSTM(128, return_sequences=True, input_shape=(self.window_size, 1)),
            Dropout(0.15),
            LSTM(64, return_sequences=True),
            Dropout(0.15),
            LSTM(32, return_sequences=False),
            Dense(16, activation="relu"),
            Dense(1),
        ])
        model.compile(optimizer="adam", loss="huber")
        return model

    def _create_sequences(self, data):
        """Create sliding window sequences."""
        X, y = [], []
        for i in range(len(data) - self.window_size):
            X.append(data[i : i + self.window_size])
            y.append(data[i + self.window_size])
        return np.array(X), np.array(y)

    def train(self, values: np.ndarray):
        """Train LSTM model on an array of values."""
        self.train_raw = values.astype(float)
        scaled = self.scaler.fit_transform(values.reshape(-1, 1)).flatten()
        self.train_scaled = scaled

        # Use smaller window if not enough data
        effective_window = min(self.window_size, len(scaled) - 4)
        if effective_window < 3:
            raise ValueError("Not enough data points for LSTM training.")
        self.window_size = effective_window

        X, y = self._create_sequences(scaled)
        if len(X) < 4:
            raise ValueError("Not enough data points for LSTM training.")

        X = X.reshape(-1, self.window_size, 1)

        self.model = self._build_model()

        early_stop = EarlyStopping(monitor="loss", patience=15, restore_best_weights=True)

        self.model.fit(
            X, y,
            epochs=self.epochs,
            batch_size=min(self.batch_size, len(X)),
            callbacks=[early_stop],
            verbose=0,
        )

    def predict(self, steps: int) -> dict:
        """Multi-step forecast with trend-aware recursive prediction."""
        if self.model is None:
            raise ValueError("Model not trained. Call train() first.")

        # Compute recent trend from raw data (last 12 months)
        recent = self.train_raw[-min(12, len(self.train_raw)):]
        if len(recent) >= 6:
            # Month-over-month trend
            diffs = np.diff(recent)
            trend_per_step = np.mean(diffs[-6:])
        else:
            trend_per_step = 0.0

        # Detect seasonality (if enough data for a full year)
        seasonal_pattern = np.zeros(12)
        if len(self.train_raw) >= 24:
            # Average each month's deviation from year mean over last 2+ years
            n_years = min(len(self.train_raw) // 12, 3)
            last_n = self.train_raw[-(n_years * 12):]
            yearly_means = [
                np.mean(last_n[i * 12 : (i + 1) * 12]) for i in range(n_years)
            ]
            for i in range(n_years):
                year_slice = last_n[i * 12 : (i + 1) * 12]
                for m in range(12):
                    if m < len(year_slice) and yearly_means[i] > 0:
                        seasonal_pattern[m] += (year_slice[m] / yearly_means[i] - 1.0)
            seasonal_pattern /= n_years

        # Generate LSTM base predictions step by step
        current_seq = self.train_scaled[-self.window_size:].tolist()
        predictions_scaled = []

        for _ in range(steps):
            x_input = np.array(current_seq[-self.window_size:]).reshape(1, self.window_size, 1)
            pred = self.model.predict(x_input, verbose=0)[0, 0]
            # Clamp to valid range but allow some room
            pred = max(0.0, min(pred, 1.2))
            predictions_scaled.append(pred)
            current_seq.append(pred)

        # Inverse transform LSTM predictions
        lstm_base = self.scaler.inverse_transform(
            np.array(predictions_scaled).reshape(-1, 1)
        ).flatten()

        # Enhance with trend and seasonality
        last_value = self.train_raw[-1]
        last_month_idx = len(self.train_raw) % 12 

        enhanced_preds = []
        for i in range(steps):
            lstm_val = lstm_base[i]
            month_idx = (last_month_idx + i + 1) % 12

            # Blend LSTM output with trend projection
            trend_proj = last_value + trend_per_step * (i + 1)
            seasonal_factor = 1.0 + seasonal_pattern[month_idx]

            # Calculate a base forecast from LSTM and recent trend
            base_forecast = 0.70 * lstm_val + 0.30 * trend_proj
            
            # Apply the full seasonal percentage modifier to recreate realistic yearly waves
            blended = base_forecast * seasonal_factor
            blended = max(blended, 0)
            enhanced_preds.append(round(float(blended), 2))

        preds = np.array(enhanced_preds)

        # In-sample evaluation
        X_train, y_train = self._create_sequences(self.train_scaled)
        X_train = X_train.reshape(-1, self.window_size, 1)
        y_pred_scaled = self.model.predict(X_train, verbose=0).flatten()

        y_actual = self.scaler.inverse_transform(y_train.reshape(-1, 1)).flatten()
        y_pred = self.scaler.inverse_transform(y_pred_scaled.reshape(-1, 1)).flatten()

        mae = float(mean_absolute_error(y_actual, y_pred))
        rmse = float(np.sqrt(mean_squared_error(y_actual, y_pred)))
        mape = compute_mape(y_actual, y_pred)

        return {
            "predictions": preds.tolist(),
            "metrics": {
                "MAE": round(mae, 4),
                "RMSE": round(rmse, 4),
                "MAPE": round(mape, 2),
            },
        }

    def get_fitted_values(self) -> list:
        """Return in-sample fitted values (inverse-scaled)."""
        if self.model is None:
            return []
        X_train, _ = self._create_sequences(self.train_scaled)
        X_train = X_train.reshape(-1, self.window_size, 1)
        y_pred_scaled = self.model.predict(X_train, verbose=0).flatten()
        y_pred = self.scaler.inverse_transform(y_pred_scaled.reshape(-1, 1)).flatten()
        return y_pred.tolist()
