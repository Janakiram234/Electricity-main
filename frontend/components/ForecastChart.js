"use client";
import {
    XAxis, YAxis, CartesianGrid, Tooltip, Legend,
    ResponsiveContainer, Area, AreaChart,
} from "recharts";

export default function ForecastChart({ historicalData, fusionPredictions, forecastDates, title }) {
    if (!historicalData || historicalData.length === 0) {
        return (
            <div className="chart-placeholder">
                <p>Select a state to see forecast data</p>
            </div>
        );
    }

    const chartData = historicalData.map((item) => ({
        date: item.date,
        historical: item.value,
        forecast: null,
    }));

    if (fusionPredictions && forecastDates) {
        if (historicalData.length > 0 && fusionPredictions.length > 0) {
            const lastVal = historicalData[historicalData.length - 1].value;
            chartData.push({
                date: historicalData[historicalData.length - 1].date,
                historical: lastVal,
                forecast: lastVal,
            });
        }
        forecastDates.forEach((date, i) => {
            chartData.push({ date, historical: null, forecast: fusionPredictions[i] ?? null });
        });
    }

    const histCount = historicalData.length + (fusionPredictions?.length > 0 ? 1 : 0);
    const displayData = chartData.length > 30
        ? chartData.slice(Math.max(0, histCount - 24))
        : chartData;

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload?.length) {
            return (
                <div className="chart-tooltip">
                    <p className="tooltip-date">{label}</p>
                    {payload.map((entry, i) => (
                        entry.value != null && (
                            <p key={i} style={{ color: entry.color }}>
                                {entry.name}: {entry.value?.toFixed(2)} GWh
                            </p>
                        )
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="chart-card">
            <h3 className="chart-title">{title || "Forecast"}</h3>
            <ResponsiveContainer width="100%" height={360}>
                <AreaChart data={displayData} margin={{ top: 5, right: 20, left: 5, bottom: 0 }}>
                    <defs>
                        <linearGradient id="gH" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1} />
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gF" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.12} />
                            <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#999" }}
                        tickFormatter={(v) => v?.slice(0, 7)}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#999" }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                    <Area
                        type="monotone"
                        dataKey="historical"
                        stroke="#2563eb"
                        strokeWidth={1.5}
                        fill="url(#gH)"
                        name="Historical"
                        dot={false}
                        connectNulls={false}
                    />
                    <Area
                        type="monotone"
                        dataKey="forecast"
                        stroke="#7c3aed"
                        strokeWidth={2}
                        strokeDasharray="5 3"
                        fill="url(#gF)"
                        name="Fusion Forecast"
                        dot={{ r: 3, fill: "#7c3aed" }}
                        connectNulls={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}
