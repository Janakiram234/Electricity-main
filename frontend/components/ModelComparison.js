"use client";
import { motion } from "framer-motion";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from "recharts";

export default function ModelComparison({ comparisonData }) {
    if (!comparisonData) return null;

    const { arima, lstm, comparison, forecast_dates } = comparisonData;

    // Build comparison chart data
    const chartData = forecast_dates.map((date, i) => ({
        date: date.slice(0, 7),
        ARIMA: arima?.predictions?.[i]?.toFixed(2) * 1 || 0,
        LSTM: lstm?.predictions?.[i]?.toFixed(2) * 1 || 0,
    }));

    // Metrics comparison data
    const metricsData = [
        {
            metric: "MAE",
            ARIMA: arima?.metrics?.MAE || 0,
            LSTM: lstm?.metrics?.MAE || 0,
        },
        {
            metric: "RMSE",
            ARIMA: arima?.metrics?.RMSE || 0,
            LSTM: lstm?.metrics?.RMSE || 0,
        },
        {
            metric: "MAPE (%)",
            ARIMA: arima?.metrics?.MAPE || 0,
            LSTM: lstm?.metrics?.MAPE || 0,
        },
    ];

    return (
        <motion.div
            className="comparison-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
        >
            <h3 className="section-title">Model Comparison</h3>

            <div className="comparison-badge">
                <span className="badge-label">Recommended Model</span>
                <span className="badge-value">{comparison?.better_model || "—"}</span>
            </div>

            <div className="comparison-charts">
                <div className="comparison-chart">
                    <h4>Forecast Values</h4>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#8E8E93" }} />
                            <YAxis tick={{ fontSize: 11, fill: "#8E8E93" }} />
                            <Tooltip
                                contentStyle={{
                                    background: "rgba(255,255,255,0.95)",
                                    border: "none",
                                    borderRadius: "12px",
                                    boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                                }}
                            />
                            <Legend />
                            <Bar dataKey="ARIMA" fill="#FF9500" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="LSTM" fill="#34C759" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="comparison-chart">
                    <h4>Error Metrics</h4>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={metricsData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="metric" tick={{ fontSize: 11, fill: "#8E8E93" }} />
                            <YAxis tick={{ fontSize: 11, fill: "#8E8E93" }} />
                            <Tooltip
                                contentStyle={{
                                    background: "rgba(255,255,255,0.95)",
                                    border: "none",
                                    borderRadius: "12px",
                                    boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
                                }}
                            />
                            <Legend />
                            <Bar dataKey="ARIMA" fill="#FF9500" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="LSTM" fill="#34C759" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </motion.div>
    );
}
