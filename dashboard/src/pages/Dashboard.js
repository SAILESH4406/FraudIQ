import { useEffect, useState } from "react";

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
} from "recharts";

import { getDashboard, getAnalytics } from "../api";

import PriorityBadge from "../components/PriorityBadge";
import SeverityBadge from "../components/SeverityBadge";


/* =========================================================
   CHART COLORS
========================================================= */

const SEVERITY_COLORS = [
    "#ef4444",
    "#f97316",
    "#eab308",
    "#22c55e",
];

const RESOLUTION_COLORS = [
    "#22c55e",
    "#ef4444",
    "#f59e0b",
    "#64748b",
];


/* =========================================================
   STAT CARD
========================================================= */

const StatCard = ({
    label,
    value,
    detail,
    color,
}) => {

    return (

        <div
            className="metric-card"
            style={{
                "--metric-accent": color,
            }}
        >

            <div className="metric-card-top">

                <span className="metric-label">
                    {label}
                </span>

                <span
                    className="metric-indicator"
                />

            </div>

            <strong className="metric-value">

                {value ?? 0}

            </strong>

            <small className="metric-detail">

                {detail}

            </small>

        </div>

    );

};


/* =========================================================
   DASHBOARD
========================================================= */

function Dashboard({
    user,
    onNavigate,
}) {


    const [
        dashboard,
        setDashboard,
    ] = useState(null);


    const [
        analytics,
        setAnalytics,
    ] = useState(null);


    const [
        loading,
        setLoading,
    ] = useState(true);


    const isAnalyst =
        user?.role?.toLowerCase() === "analyst";


    /* =====================================================
       LOAD DASHBOARD DATA
    ===================================================== */

    async function loadDashboard() {

        try {

            setLoading(true);


            const dashboardData =
                await getDashboard();


            setDashboard(
                dashboardData
            );


            /*
             * Analytics is only required
             * for the fraud resolution chart.
             *
             * Analysts do not need the
             * lower dashboard row.
             */

            if (!isAnalyst) {

                const analyticsData =
                    await getAnalytics();


                setAnalytics(
                    analyticsData
                );

            }

        }

        catch (error) {

            console.error(
                "Dashboard loading failed:",
                error
            );

        }

        finally {

            setLoading(false);

        }

    }


    /* =====================================================
       AUTO REFRESH
    ===================================================== */

    useEffect(() => {

        loadDashboard();


        const timer =
            setInterval(
                loadDashboard,
                15000
            );


        return () =>
            clearInterval(timer);


    }, [isAnalyst]);


    /* =====================================================
       LOADING
    ===================================================== */

    if (loading && !dashboard) {

        return (

            <main className="page dashboard-page">

                <div className="dashboard-loading">

                    Loading dashboard...

                </div>

            </main>

        );

    }


    if (!dashboard) {

        return (

            <main className="page dashboard-page">

                <div className="empty-state">

                    Unable to load dashboard data.

                    <button
                        onClick={loadDashboard}
                    >

                        Retry

                    </button>

                </div>

            </main>

        );

    }


    /* =====================================================
       DATA
    ===================================================== */

    const metrics =
        dashboard.metrics || {};


    const investigations =
        dashboard.recent_cases || [];


    const users =
        dashboard.top_users || [];


    const severity =
        dashboard.severity || [];


    /*
     * Analytics resolution data.
     *
     * Supports several possible backend shapes
     * so the frontend remains robust.
     */

    const resolutionData = (
        analytics?.resolution_distribution || []
    ).map((item) => ({
        name: item._id || "Unknown",
        value: item.count || 0,
    }));


    const criticalCases =

        severity.find(

            item =>

                item._id?.toUpperCase() ===
                "CRITICAL"

        )?.count || 0;


    return (

        <main className="page dashboard-page">


            {/* =================================================
                HERO HEADER
            ================================================= */}

            <section className="hero-panel dashboard-hero">


                <div className="hero-content">


                    <span className="eyebrow">

                        ENTERPRISE FRAUD OPERATIONS

                    </span>


                    <h1>

                        {isAnalyst

                            ? "Investigation Command Center"

                            : "Fraud Intelligence Overview"

                        }

                    </h1>


                    <p>

                        {isAnalyst

                            ? "Monitor investigations, review cases and respond to fraud events."

                            : "Executive overview of enterprise fraud operations."

                        }

                    </p>


                </div>


                <div className="hero-meta">


                    <div className="hero-user-info">


                        <span>

                            User

                        </span>


                        <strong>

                            {user?.username || "User"}

                        </strong>


                    </div>


                    <div className="hero-user-info">


                        <span>

                            Role

                        </span>


                        <strong>

                            {user?.role || "—"}

                        </strong>


                    </div>


                    <button

                        className="secondary-button"

                        onClick={loadDashboard}

                    >

                        Refresh

                    </button>


                </div>


            </section>


            {/* =================================================
                METRICS
            ================================================= */}

            <section className="metric-grid">


                <StatCard

                    label="Total Cases"

                    value={
                        metrics.total_cases
                    }

                    detail="All investigations"

                    color="#38bdf8"

                />


                <StatCard

                    label="Open Cases"

                    value={
                        metrics.open_cases
                    }

                    detail="Pending Review"

                    color="#f59e0b"

                />


                <StatCard

                    label="Critical Cases"

                    value={
                        criticalCases
                    }

                    detail="Highest Risk"

                    color="#ef4444"

                />


                <StatCard

                    label="Average Risk"

                    value={
                        metrics.average_risk
                    }

                    detail="Risk Score"

                    color="#8b5cf6"

                />


            </section>


            {/* =================================================
                MAIN DASHBOARD ROW
            ================================================= */}

            <section className="dashboard-grid dashboard-grid-primary">


                {/* =================================================
                    LATEST INVESTIGATIONS
                ================================================= */}

                <article className="panel dashboard-panel">


                    <div className="panel-header">


                        <div>

                            <h2>

                                Latest Investigations

                            </h2>


                            <p>

                                Recent investigation queue

                            </p>

                        </div>


                        <button

                            className="panel-link"

                            onClick={() =>
                                onNavigate(
                                    "cases"
                                )
                            }

                        >

                            View All Investigations →

                        </button>


                    </div>


                    <div className="stack-list">


                        {investigations.length === 0 ? (

                            <div className="empty-state">

                                No recent investigations.

                            </div>

                        ) : (

                            investigations.map(

                                item => (

                                    <div

                                        className="stack-row investigation-row"

                                        key={
                                            item.case_id
                                        }

                                    >


                                        <div className="stack-row-main">


                                            <strong>

                                                {item.case_id?.slice(
                                                    0,
                                                    8
                                                )}

                                            </strong>


                                            <small>

                                                {item.merchant}

                                                {" · "}

                                                User{" "}

                                                {item.user_id}

                                            </small>


                                        </div>


                                        <div className="inline-badges">


                                            <SeverityBadge

                                                severity={
                                                    item.severity
                                                }

                                            />


                                            <PriorityBadge

                                                priority={
                                                    item.priority
                                                }

                                            />


                                        </div>


                                    </div>

                                )

                            )

                        )}

                    </div>


                </article>


                {/* =================================================
                    RISK DISTRIBUTION
                ================================================= */}

                <article className="panel dashboard-panel">


                    <div className="panel-header">


                        <div>

                            <h2>

                                Risk Distribution

                            </h2>


                            <p>

                                Current case severity breakdown

                            </p>

                        </div>


                    </div>


                    <div className="chart-container">


                        <ResponsiveContainer

                            width="100%"

                            height={280}

                        >


                            <PieChart>


                                <Pie

                                    data={
                                        severity
                                    }

                                    dataKey="count"

                                    nameKey="_id"

                                    cx="50%"

                                    cy="45%"

                                    outerRadius={88}

                                    innerRadius={52}

                                    paddingAngle={3}

                                    label

                                >


                                    {severity.map(

                                        (

                                            entry,

                                            index

                                        ) => (

                                            <Cell

                                                key={
                                                    entry._id ||
                                                    index
                                                }

                                                fill={

                                                    SEVERITY_COLORS[

                                                        index %

                                                        SEVERITY_COLORS.length

                                                    ]

                                                }

                                            />

                                        )

                                    )}


                                </Pie>


                                <Tooltip />


                                <Legend

                                    verticalAlign="bottom"

                                />


                            </PieChart>


                        </ResponsiveContainer>


                    </div>


                </article>


            </section>


            {/* =================================================
                LOWER ROW
                HIDDEN FOR ANALYSTS
            ================================================= */}

            {!isAnalyst && (


                <section className="dashboard-grid dashboard-grid-secondary">


                    {/* =================================================
                        FRAUD RESOLUTION DISTRIBUTION
                    ================================================= */}

                    <article className="panel dashboard-panel">


                        <div className="panel-header">


                            <div>

                                <h2>

                                    Fraud Resolution Distribution

                                </h2>


                                <p>

                                    Investigation outcomes

                                </p>

                            </div>


                            <button

                                className="panel-link"

                                onClick={() =>
                                    onNavigate(
                                        "analytics"
                                    )
                                }

                            >

                                View Analytics →

                            </button>


                        </div>


                        <div className="chart-container">


                            {resolutionData.length === 0 ? (

                                <div className="empty-state">

                                    No resolution data available.

                                </div>

                            ) : (


                                <ResponsiveContainer

                                    width="100%"

                                    height={280}

                                >


                                    <PieChart>


                                        <Pie

                                            data={resolutionData}
                                            dataKey="value"
                                            nameKey="name"

                                            cx="50%"

                                            cy="45%"

                                            outerRadius={88}

                                            innerRadius={52}

                                            paddingAngle={3}

                                            label

                                        >


                                            {resolutionData.map(

                                                (

                                                    entry,

                                                    index

                                                ) => (

                                                    <Cell

                                                        key={`${entry.name}-${index}`}
                                                        fill={

                                                            RESOLUTION_COLORS[

                                                                index %

                                                                RESOLUTION_COLORS.length

                                                            ]

                                                        }

                                                    />

                                                )

                                            )}


                                        </Pie>


                                        <Tooltip />


                                        <Legend

                                            verticalAlign="bottom"

                                        />


                                    </PieChart>


                                </ResponsiveContainer>

                            )}

                        </div>


                    </article>


                    {/* =================================================
                        USER INTELLIGENCE
                    ================================================= */}

                    <article className="panel dashboard-panel">


                        <div className="panel-header">


                            <div>

                                <h2>

                                    User Intelligence

                                </h2>


                                <p>

                                    Highest-risk users

                                </p>

                            </div>


                            <button

                                className="panel-link"

                                onClick={() =>
                                    onNavigate(
                                        "profiles"
                                    )
                                }

                            >

                                View All →

                            </button>


                        </div>


                        <div className="stack-list">


                            {users.length === 0 ? (

                                <div className="empty-state">

                                    No user intelligence data available.

                                </div>

                            ) : (


                                users.map(

                                    userItem => (

                                        <div

                                            className="stack-row user-intelligence-row"

                                            key={
                                                userItem._id
                                            }

                                        >


                                            <div className="stack-row-main">


                                                <strong>

                                                    User{" "}

                                                    {
                                                        userItem._id
                                                    }

                                                </strong>


                                                <small>

                                                    {
                                                        userItem.transactions
                                                    }{" "}

                                                    transactions

                                                </small>


                                            </div>


                                            <strong

                                                className="risk-pill"

                                            >

                                                {Number(

                                                    userItem.average_risk

                                                ).toFixed(

                                                    1

                                                )}

                                            </strong>


                                        </div>

                                    )

                                )

                            )}

                        </div>


                    </article>


                </section>

            )}


        </main>

    );

}


export default Dashboard;