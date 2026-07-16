import { useEffect, useState } from "react";
import {
    BarChart,
    Bar,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

import { getAnalytics } from "../api";
import AnalyticsCards from "../components/AnalyticsCards";

const chartColors = ["#38bdf8", "#8b5cf6", "#34d399", "#f59e0b", "#fb7185"];

function AnalyticsPage() {
    const [analytics, setAnalytics] = useState(null);

    async function loadAnalytics() {
        try {
            const data = await getAnalytics();
            setAnalytics(data);
        } catch (err) {
            console.error(err);
        }
    }

    useEffect(() => {
        loadAnalytics();
    }, []);

    if (!analytics) {
        return <div className="page muted">Loading enterprise analytics…</div>;
    }

    const severityData = (analytics.severity_distribution || []).map((item) => ({
        name: item._id || "Unknown",
        value: item.count || 0,
    }));

    const priorityData = (analytics.priority_distribution || []).map((item) => ({
        name: item._id || "Unknown",
        value: item.count || 0,
    }));

    const resolutionData = (analytics.resolution_distribution || []).map((item) => ({
        name: item._id || "Unknown",
        value: item.count || 0,
    }));

    const merchantData = (analytics.merchant_distribution || []).map((item) => ({
        name: item._id || "Unknown",
        value: item.count || 0,
    }));

    const fraudTrendData = (analytics.fraud_trend || []).map((item) => ({
        date: item._id,
        frauds: item.count || 0,
    }));

    const dailyCases = analytics.daily_cases || [];
    const weeklyCases = analytics.weekly_cases || [];
    const monthlyCases = analytics.monthly_cases || [];

    return (
        <main className="page analytics-page">
            <section className="hero-panel analytics-hero">
                <div>
                    <p className="eyebrow">ENTERPRISE ANALYTICS</p>
                    <h1>Fraud & Investigation Performance</h1>
                    <p>Executive monitoring of case mix, risk posture, merchant activity, and investigation throughput through bounded MongoDB aggregations.</p>
                </div>
                <div className="hero-meta">
                    <div>
                        <span>Resolved Cases</span>
                        <strong>{(analytics.fraud_cases || 0) + (analytics.legit_cases || 0)}</strong>
                    </div>
                    <div>
                        <span>Average Risk</span>
                        <strong>{analytics.average_risk_score ?? 0}</strong>
                    </div>
                </div>
            </section>

            <AnalyticsCards analytics={analytics} />

            <section className="analytics-grid">
                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Severity Distribution</h2>
                            <p>Case severity mix across current investigations.</p>
                        </div>
                    </div>
                    <div className="chart-shell">
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={severityData}>
                                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#38bdf8" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </article>

                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Priority Distribution</h2>
                            <p>Operational prioritization by case queue.</p>
                        </div>
                    </div>
                    <div className="chart-shell">
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={priorityData}>
                                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#8b5cf6" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </article>
            </section>

            <section className="analytics-grid">
                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Fraud Trend</h2>
                            <p>Confirmed fraud outcomes over recent days.</p>
                        </div>
                    </div>
                    <div className="chart-shell">
                        <ResponsiveContainer width="100%" height={260}>
                            <LineChart data={fraudTrendData}>
                                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                                <XAxis dataKey="date" tickLine={false} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Line type="monotone" dataKey="frauds" stroke="#fb7185" strokeWidth={3} dot={{ r: 3 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </article>

                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Resolution Distribution</h2>
                            <p>Fraud versus legitimate outcomes.</p>
                        </div>
                    </div>
                    <div className="chart-shell">
                        <ResponsiveContainer width="100%" height={260}>
                            <PieChart>
                                <Pie data={resolutionData} dataKey="value" nameKey="name" outerRadius={90} innerRadius={52} paddingAngle={2}>
                                    {resolutionData.map((entry, index) => (
                                        <Cell key={`${entry.name}-${index}`} fill={chartColors[index % chartColors.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </article>
            </section>

            <section className="analytics-grid">
                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Case Volume</h2>
                            <p>Daily, weekly, and monthly throughput.</p>
                        </div>
                    </div>
                    <div className="analytics-list">
                        <div className="analytics-list-item">
                            <span>Daily Cases</span>
                            <strong>{dailyCases[dailyCases.length - 1]?.count || 0}</strong>
                        </div>
                        <div className="analytics-list-item">
                            <span>Weekly Cases</span>
                            <strong>{weeklyCases[weeklyCases.length - 1]?.count || 0}</strong>
                        </div>
                        <div className="analytics-list-item">
                            <span>Monthly Cases</span>
                            <strong>{monthlyCases[monthlyCases.length - 1]?.count || 0}</strong>
                        </div>
                    </div>
                </article>

                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Merchant Distribution</h2>
                            <p>Most active merchant channels.</p>
                        </div>
                    </div>
                    <div className="analytics-list">
                        {merchantData.map((item, index) => (
                            <div className="analytics-list-item" key={item.name}>
                                <span>{item.name}</span>
                                <strong>{item.value}</strong>
                            </div>
                        ))}
                    </div>
                </article>
            </section>

            <section className="analytics-grid">
                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Top Risky Users</h2>
                            <p>Highest average risk by user profile.</p>
                        </div>
                    </div>
                    <div className="analytics-list">
                        {(analytics.top_risky_users || []).map((item) => (
                            <div className="analytics-list-item" key={item._id}>
                                <span>User {item._id}</span>
                                <strong>{Number(item.average_risk || 0).toFixed(1)}</strong>
                            </div>
                        ))}
                    </div>
                </article>

                <article className="panel analytics-panel">
                    <div className="panel-header">
                        <div>
                            <h2>Top Risky Merchants</h2>
                            <p>Highest average risk by merchant.</p>
                        </div>
                    </div>
                    <div className="analytics-list">
                        {(analytics.top_risky_merchants || []).map((item) => (
                            <div className="analytics-list-item" key={item._id}>
                                <span>{item._id}</span>
                                <strong>{Number(item.average_risk || 0).toFixed(1)}</strong>
                            </div>
                        ))}
                    </div>
                </article>
            </section>
        </main>
    );
}

export default AnalyticsPage;
