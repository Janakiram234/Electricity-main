"use client";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ProtectedRoute from "@/components/ProtectedRoute";
import Navbar from "@/components/Navbar";
import ForecastChart from "@/components/ForecastChart";
import MetricsCard from "@/components/MetricsCard";
import { fetchStates, fetchHistorical, forecast } from "@/lib/api";

const HORIZONS = [
    { key: "next_month", label: "Next Month" },
    { key: "next_3_months", label: "Next 3 Months" },
    { key: "next_6_months", label: "Next 6 Months" },
    { key: "next_year", label: "Next Year" },
];

const SEASONS = ["All", "Winter", "Summer", "Monsoon", "Autumn"];

export default function DashboardPage() {
    const [states, setStates] = useState([]);
    const [selectedState, setSelectedState] = useState("");
    const [selectedHorizon, setSelectedHorizon] = useState("next_month");
    const [selectedSeason, setSelectedSeason] = useState("All");
    const [historicalData, setHistoricalData] = useState([]);
    const [fusionPredictions, setFusionPredictions] = useState(null);
    const [forecastDates, setForecastDates] = useState([]);
    const [fusionMetrics, setFusionMetrics] = useState(null);
    const [weights, setWeights] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState("");

    // Load states on mount
    useEffect(() => {
        fetchStates()
            .then(setStates)
            .catch(() => setStatusMsg("⚠️ Cannot connect to backend. Please check your network or API configuration."));
    }, []);

    // Auto-forecast when state or season changes
    const runForecast = useCallback(async (state, horizon, season) => {
        if (!state) return;
        setIsLoading(true);
        setStatusMsg("");
        try {
            // Fetch historical data
            const histData = await fetchHistorical(state, season);
            setHistoricalData(histData.data || []);

            // Run fusion forecast (auto-trains if needed)
            const result = await forecast(state, horizon, season);
            setFusionPredictions(result.fusion.predictions);
            setForecastDates(result.forecast_dates);
            setFusionMetrics(result.fusion.metrics);
            setWeights(result.fusion.weights);
            setStatusMsg(
                `✅ Forecasted ${result.steps} month(s) ahead using ${result.data_points} data points`
            );
        } catch (err) {
            setStatusMsg(`❌ ${err.message}`);
            setFusionPredictions(null);
            setForecastDates([]);
            setFusionMetrics(null);
            setWeights(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Trigger forecast on state/season change
    useEffect(() => {
        if (selectedState) {
            runForecast(selectedState, selectedHorizon, selectedSeason);
        }
    }, [selectedState, selectedSeason]);

    // Re-forecast on horizon change (if state is selected)
    useEffect(() => {
        if (selectedState && !isLoading) {
            runForecast(selectedState, selectedHorizon, selectedSeason);
        }
    }, [selectedHorizon]);

    const currentSeason = (() => {
        const month = new Date().getMonth() + 1;
        if ([12, 1, 2].includes(month)) return "Winter";
        if ([3, 4, 5].includes(month)) return "Summer";
        if ([6, 7, 8, 9].includes(month)) return "Monsoon";
        return "Autumn";
    })();

    return (
        <ProtectedRoute>
            <Navbar />
            <main className="dashboard">
                <motion.div
                    className="dashboard-header"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="header-content">
                        <h1 className="page-title">Electricity Demand Forecast</h1>
                        <p className="page-subtitle">
                            AI-powered fusion of ARIMA &amp; LSTM for precise predictions
                        </p>
                    </div>
                    <div className="season-badge">
                        <span className="season-dot" />
                        Current Season: <strong>{currentSeason}</strong>
                    </div>
                </motion.div>

                {/* Controls */}
                <motion.div
                    className="controls-bar"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                >
                    <div className="control-group">
                        <label>State</label>
                        <select
                            value={selectedState}
                            onChange={(e) => setSelectedState(e.target.value)}
                            className="select-input"
                        >
                            <option value="">Select a state</option>
                            {states.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="control-group">
                        <label>Season Filter</label>
                        <select
                            value={selectedSeason}
                            onChange={(e) => setSelectedSeason(e.target.value)}
                            className="select-input"
                        >
                            {SEASONS.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="control-group" style={{ gridColumn: "1 / -1" }}>
                        <label>Forecast Horizon</label>
                        <div className="horizon-toggle">
                            {HORIZONS.map((h) => (
                                <button
                                    key={h.key}
                                    className={`horizon-btn ${selectedHorizon === h.key ? "active" : ""}`}
                                    onClick={() => setSelectedHorizon(h.key)}
                                >
                                    {h.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </motion.div>

                {/* Status message */}
                <AnimatePresence>
                    {statusMsg && (
                        <motion.div
                            className="status-bar"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                        >
                            {statusMsg}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Stats summary */}
                {historicalData.length > 0 && (
                    <motion.div
                        className="stats-row"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        <div className="stat-card">
                            <span className="stat-value">{historicalData.length}</span>
                            <span className="stat-label">Data Points</span>
                        </div>
                        <div className="stat-card">
                            <span className="stat-value">
                                {historicalData[historicalData.length - 1]?.value?.toFixed(1)} GWh
                            </span>
                            <span className="stat-label">Latest Reading</span>
                        </div>
                        <div className="stat-card">
                            <span className="stat-value">
                                {(
                                    historicalData.reduce((a, b) => a + b.value, 0) / historicalData.length
                                ).toFixed(1)}{" "}
                                GWh
                            </span>
                            <span className="stat-label">Average</span>
                        </div>
                        <div className="stat-card">
                            <span className="stat-value">
                                {fusionPredictions
                                    ? `${(
                                        fusionPredictions.reduce((a, b) => a + b, 0) /
                                        fusionPredictions.length
                                    ).toFixed(1)} GWh`
                                    : "—"}
                            </span>
                            <span className="stat-label">Avg Predicted</span>
                        </div>
                    </motion.div>
                )}

                {/* Forecast Chart */}
                <ForecastChart
                    historicalData={historicalData}
                    fusionPredictions={fusionPredictions}
                    forecastDates={forecastDates}
                    title={
                        selectedState
                            ? `${selectedState} — AI Fusion Forecast`
                            : "Select a state to begin"
                    }
                />

                {/* Fusion Metrics */}
                <MetricsCard fusionMetrics={fusionMetrics} weights={weights} />

                {/* Loading overlay */}
                <AnimatePresence>
                    {isLoading && (
                        <motion.div
                            className="loading-overlay"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                        >
                            <div className="loading-content">
                                <div className="loading-spinner large" />
                                <p>Analyzing data & generating forecast...</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </ProtectedRoute>
    );
}
