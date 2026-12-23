"use client";

export default function MetricsCard({ fusionMetrics, weights }) {
    if (!fusionMetrics) return null;

    const metrics = [
        { key: "MAE", label: "Mean Abs. Error", unit: "GWh" },
        { key: "RMSE", label: "Root Mean Sq. Error", unit: "GWh" },
        { key: "MAPE", label: "Mean Abs. % Error", unit: "%" },
    ];

    return (
        <div className="metrics-section">
            <h3 className="section-title">Model Accuracy</h3>

            {weights && (
                <div className="fusion-weights">
                    <span className="weight-label">Blend</span>
                    <div className="weight-bar-container">
                        <div
                            className="weight-bar arima-weight"
                            style={{ width: `${weights.arima * 100}%` }}
                        >
                            ARIMA {(weights.arima * 100).toFixed(0)}%
                        </div>
                        <div
                            className="weight-bar lstm-weight"
                            style={{ width: `${weights.lstm * 100}%` }}
                        >
                            LSTM {(weights.lstm * 100).toFixed(0)}%
                        </div>
                    </div>
                </div>
            )}

            <div className="metrics-grid">
                {metrics.map((m) => (
                    <div key={m.key} className="metric-card-fusion">
                        <div className="metric-info">
                            <span className="metric-label-sm">{m.label}</span>
                            <span className="metric-value-lg">
                                {fusionMetrics[m.key]?.toFixed(2)}
                                <span className="metric-unit-sm">{m.unit}</span>
                            </span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
