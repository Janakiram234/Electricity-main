import pandas as pd
import numpy as np
from config import DATA_PATH


def get_season(month: int) -> str:
    """Infer season from month number (Indian climate)."""
    if month in [12, 1, 2]:
        return "Winter"
    elif month in [3, 4, 5]:
        return "Summer"
    elif month in [6, 7, 8, 9]:
        return "Monsoon"
    else:
        return "Autumn"


def load_raw_data() -> pd.DataFrame:
    """Load the full CSV dataset."""
    df = pd.read_csv(DATA_PATH)
    return df


def get_available_states() -> list:
    """Return list of unique states in the dataset."""
    df = load_raw_data()
    states = sorted(df["State"].dropna().unique().tolist())
    return states


def get_generation_data(state: str) -> pd.DataFrame:
    """
    Filter dataset for Total Electricity Generation (GWh) for a given state.
    Returns a DataFrame with columns: Date, Value, Season
    """
    df = load_raw_data()

    mask = (
        (df["State"] == state)
        & (df["Category"] == "Electricity generation")
        & (df["Variable"] == "Total Generation")
        & (df["Unit"] == "GWh")
    )
    filtered = df.loc[mask, ["Date", "Value"]].copy()

    # Clean and parse
    filtered["Date"] = pd.to_datetime(filtered["Date"])
    filtered["Value"] = pd.to_numeric(filtered["Value"], errors="coerce")
    filtered = filtered.dropna(subset=["Value"])
    filtered = filtered.sort_values("Date").reset_index(drop=True)

    # Add season column
    filtered["Season"] = filtered["Date"].dt.month.apply(get_season)
    filtered["Month"] = filtered["Date"].dt.month
    filtered["Year"] = filtered["Date"].dt.year

    return filtered


def prepare_lstm_data(values: np.ndarray, window_size: int = 6):
    """
    Create sliding-window sequences for LSTM input.
    Returns X (samples, window_size, 1), y (samples,)
    """
    X, y = [], []
    for i in range(len(values) - window_size):
        X.append(values[i : i + window_size])
        y.append(values[i + window_size])
    X = np.array(X).reshape(-1, window_size, 1)
    y = np.array(y)
    return X, y


def get_season_filtered_data(state: str, season: str = None) -> pd.DataFrame:
    """Optionally filter data by season."""
    df = get_generation_data(state)
    if season and season != "All":
        df = df[df["Season"] == season].reset_index(drop=True)
    return df
