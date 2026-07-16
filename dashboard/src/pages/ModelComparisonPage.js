import { useEffect, useState } from "react";
import {
    Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { getModelMetrics } from "../api";

function ConfusionMatrix({ matrix, title }) {
    if (!matrix) return <p className="muted">No data</p>;
    const [[tn, fp], [fn, tp]] = matrix;
    const cell = (value, tone, label) => (
        <div style={{ padding: 16, borderRadius: 8, textAlign: "center", background: tone, color: "white", fontWeight: 700, fontSize: 20 }}>
            {value}
            <div style={{ fontSize: 11, fontWeight: 400 }}>{label}</div>
        </div>
    );
    return (
        <div>
            <h4 style={{ marginBottom: 8 }}>{title}</h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, maxWidth: 260 }}>
                {cell(tn, "#1b7a3d", "True Legit")}
                {cell(fp, "#b91c1c", "False Fraud")}
                {cell(fn, "#b91c1c", "False Legit")}
                {cell(tp, "#1b7a3d", "True Fraud")}
            </div>
        </div>
    );
}

function MetricRow({ label, oldValue, newValue }) {
    const delta = (newValue ?? 0) - (oldValue ?? 0);
    const improved = delta > 0.0001;
    const worsened = delta < -0.0001;
    return (
        <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #2f3b4f" }}>
            <strong>{label}</strong>
            <div style={{ display: "flex", gap: 16 }}>
                <span style={{ color: "#8da0bb", width: 40 }}>{oldValue ?? "-"}</span>
                <span style={{ width: 40 }}>{newValue ?? "-"}</span>
                <span style={{ color: improved ? "#34d399" : worsened ? "#fb7185" : "#8da0bb", minWidth: 60, textAlign: "right" }}>
                    {oldValue != null ? (improved ? "▲" : worsened ? "▼" : "—") + Math.abs(delta).toFixed(4) : ""}
                </span>
            </div>
        </div>
    );
}

function ModelComparisonPage() {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        getModelMetrics().then(setData).catch((err) => setError(err.message || "Unable to load model metrics"));
    }, []);

    if (error) return <div className="page muted">{error}</div>;
    if (!data) return <div className="page muted">Loading model comparison…</div>;

    const latest = data.latest;
    if (!latest) {
        return (
            <main className="page">
                <section className="hero-panel">
                    <p className="eyebrow">MODEL COMPARISON</p>
                    <h1>No retraining runs yet</h1>
                    <p>Run retrain_model.py after resolving cases to see old vs new model performance here.</p>
                </section>
            </main>
        );
    }

    const oldMetrics = latest.old_metrics;
    const newMetrics = latest.new_metrics || latest.metrics;
    const chartData = ["accuracy", "precision", "recall", "f1"].map((key) => ({
        name: key,
        Old: oldMetrics ? oldMetrics[key] : 0,
        New: newMetrics ? newMetrics[key] : 0,
    }));

    return (
        <main className="page">
            <section className="hero-panel">
                <p className="eyebrow">MODEL COMPARISON</p>
                <h1>Retraining Results — {latest.model_version}</h1>
                <p>Trained {latest.trained_at ? new Date(latest.trained_at).toLocaleString() : "-"}. {latest.deployed ? "Deployed to production." : "Not yet deployed."}</p>
            </section>

            <div className="panel" style={{ padding: 20, marginTop: 16 }}>
                <h2 style={{ marginTop: 0 }}>Accuracy / Precision / Recall / F1</h2>
                <div className="chart-shell">
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={chartData}>
                            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                            <XAxis dataKey="name" tickLine={false} axisLine={false} />
                            <YAxis tickLine={false} axisLine={false} domain={[0, 1]} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="Old" fill="#8da0bb" radius={[6, 6, 0, 0]} />
                            <Bar dataKey="New" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                {!oldMetrics && <p className="muted" style={{ marginTop: 8 }}>No previously deployed model was found, so this is the new model's baseline only.</p>}
            </div>

            <div className="panel" style={{ padding: 20, marginTop: 16 }}>
                <h2 style={{ marginTop: 0 }}>Metric Detail</h2>
                <MetricRow label="Accuracy" oldValue={oldMetrics?.accuracy} newValue={newMetrics?.accuracy} />
                <MetricRow label="Precision" oldValue={oldMetrics?.precision} newValue={newMetrics?.precision} />
                <MetricRow label="Recall" oldValue={oldMetrics?.recall} newValue={newMetrics?.recall} />
                <MetricRow label="F1 Score" oldValue={oldMetrics?.f1} newValue={newMetrics?.f1} />
            </div>

            <div className="panel" style={{ padding: 20, marginTop: 16, display: "flex", gap: 40, flexWrap: "wrap" }}>
                <ConfusionMatrix matrix={oldMetrics?.confusion_matrix} title="Old Model" />
                <ConfusionMatrix matrix={newMetrics?.confusion_matrix} title="New Model" />
            </div>

            {data.history?.length > 1 && (
                <div className="panel" style={{ padding: 20, marginTop: 16 }}>
                    <h2 style={{ marginTop: 0 }}>Retraining History</h2>
                    {data.history.slice().reverse().map((run) => (
                        <div key={run.model_version} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #2f3b4f" }}>
                            <span>{run.model_version}</span>
                            <span className="muted">{run.trained_at ? new Date(run.trained_at).toLocaleString() : "-"}</span>
                            <span>{run.deployed ? "Deployed" : "Not deployed"}</span>
                        </div>
                    ))}
                </div>
            )}
        </main>
    );
}

export default ModelComparisonPage;