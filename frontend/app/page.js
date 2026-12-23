"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { fetchStates } from "@/lib/api";

export default function HomePage() {
    const { user } = useAuth();
    const router = useRouter();

    useEffect(() => {
        // Wake up backend on load (silently)
        fetchStates().catch(() => { });
    }, []);

    return (
        <div className="landing-page">
            <nav className="landing-nav">
                <div className="navbar-brand">
                    <span className="brand-icon">⚡</span>
                    <span className="brand-text">ElectriForecast</span>
                </div>
                <div className="landing-nav-links">
                    {user ? (
                        <button className="btn-primary-sm" onClick={() => router.push("/dashboard")}>
                            Dashboard
                        </button>
                    ) : (
                        <>
                            <button className="btn-ghost" onClick={() => router.push("/login")}>
                                Sign in
                            </button>
                            <button className="btn-primary-sm" onClick={() => router.push("/signup")}>
                                Get started
                            </button>
                        </>
                    )}
                </div>
            </nav>

            <section className="hero">
                <h1 className="hero-title">
                    Predict electricity<br />
                    <span className="gradient-text">demand with AI</span>
                </h1>
                <p className="hero-subtitle">
                    Combining ARIMA statistical models with LSTM neural networks
                    to forecast state-wise electricity generation across India.
                </p>
                <div className="hero-actions">
                    <button className="btn-hero" onClick={() => router.push(user ? "/dashboard" : "/signup")}>
                        {user ? "Open dashboard" : "Get started"}
                    </button>
                    <button className="btn-hero-outline" onClick={() => {
                        document.querySelector('.features')?.scrollIntoView({ behavior: 'smooth' });
                    }}>
                        Learn more
                    </button>
                </div>
            </section>

            <section className="hero-visual-section">
                <div className="hero-visual">
                    <div className="hero-dashboard-preview">
                        <div className="preview-topbar">
                            <div className="preview-dots">
                                <span className="dot red" />
                                <span className="dot yellow" />
                                <span className="dot green" />
                            </div>
                            <span className="preview-title">ElectriForecast</span>
                        </div>
                        <div className="preview-content">
                            <div className="preview-sidebar">
                                <div className="preview-stat-mini">
                                    <span className="mini-label">Current</span>
                                    <span className="mini-value">8,241 GWh</span>
                                </div>
                                <div className="preview-stat-mini">
                                    <span className="mini-label">Forecast</span>
                                    <span className="mini-value accent">8,650 GWh</span>
                                </div>
                                <div className="preview-stat-mini">
                                    <span className="mini-label">Accuracy</span>
                                    <span className="mini-value green-val">96.4%</span>
                                </div>
                            </div>
                            <div className="preview-chart-area">
                                <svg viewBox="0 0 400 160" className="preview-chart-svg">
                                    <defs>
                                        <linearGradient id="hg1" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.15" />
                                            <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                                        </linearGradient>
                                        <linearGradient id="hg2" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#16a34a" stopOpacity="0.15" />
                                            <stop offset="100%" stopColor="#16a34a" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    <path d="M0,120 Q40,110 80,95 T160,80 T240,60 T280,70" fill="none" stroke="#2563eb" strokeWidth="2" />
                                    <path d="M0,120 Q40,110 80,95 T160,80 T240,60 T280,70 L280,160 L0,160 Z" fill="url(#hg1)" />
                                    <path d="M280,70 Q310,55 340,45 T400,35" fill="none" stroke="#16a34a" strokeWidth="2" strokeDasharray="5 3" />
                                    <path d="M280,70 Q310,55 340,45 T400,35 L400,160 L280,160 Z" fill="url(#hg2)" />
                                    <circle cx="280" cy="70" r="3" fill="#2563eb" />
                                    <circle cx="340" cy="45" r="3" fill="#16a34a" />
                                </svg>
                                <div className="preview-legend">
                                    <span className="legend-item"><span className="legend-dot blue" /> Historical</span>
                                    <span className="legend-item"><span className="legend-dot green-dot" /> Forecast</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="features">
                <p className="features-heading">How it works</p>
                <div className="feature-grid">
                    <div className="feature-card">
                        <div className="feature-icon blue">A</div>
                        <h3>ARIMA Model</h3>
                        <p>Statistical time-series analysis for capturing trends and seasonality patterns.</p>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon green">L</div>
                        <h3>LSTM Network</h3>
                        <p>Deep learning model that learns long-term dependencies in sequential data.</p>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon orange">F</div>
                        <h3>Fusion Engine</h3>
                        <p>Adaptive weighting blends both models for higher accuracy predictions.</p>
                    </div>
                    <div className="feature-card">
                        <div className="feature-icon purple">36</div>
                        <h3>All States</h3>
                        <p>Coverage across every Indian state and union territory with monthly data.</p>
                    </div>
                </div>
            </section>

            <footer className="landing-footer">
                <p>Built with FastAPI, Next.js, and TensorFlow</p>
            </footer>
        </div>
    );
}
