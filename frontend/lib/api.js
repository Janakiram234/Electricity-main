const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export async function fetchStates() {
    const res = await fetch(`${API_BASE}/states`);
    if (!res.ok) throw new Error("Failed to fetch states");
    const data = await res.json();
    return data.states;
}

export async function fetchHistorical(state, season = "All") {
    const res = await fetch(
        `${API_BASE}/historical?state=${encodeURIComponent(state)}&season=${season}`
    );
    if (!res.ok) throw new Error("Failed to fetch historical data");
    return res.json();
}

export async function forecast(state, horizon, season = "All") {
    const res = await fetch(`${API_BASE}/forecast`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, horizon, season }),
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Forecast failed");
    }
    return res.json();
}
