import React, { useState } from "react";

import Dashboard from "./pages/Dashboard";
import CasesPage from "./pages/CasesPage";
import ProfilesPage from "./pages/ProfilesPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ModelComparisonPage from "./pages/ModelComparisonPage";
import Sidebar from "./components/Sidebar";

function AppLayout({ user, onLogout }) {
    const [page, setPage] = useState("dashboard");

    const [theme, setTheme] = useState(
        () => localStorage.getItem("fraudiq_theme") || "dark"
    );

    const toggleTheme = () => {
        setTheme((current) => {
            const next = current === "dark" ? "light" : "dark";

            localStorage.setItem("fraudiq_theme", next);

            return next;
        });
    };

    return (
        <div className="app-shell" data-theme={theme}>

            <Sidebar
                page={page}
                setPage={setPage}
                user={user}
                onLogout={onLogout}
                theme={theme}
                onToggleTheme={toggleTheme}
            />

            <main className="app-main">

                {page === "dashboard" && (
                    <Dashboard
                        onNavigate={setPage}
                        user={user}
                    />
                )}

                {page === "cases" && (
                    <CasesPage />
                )}

                {page === "profiles" && (
                    <ProfilesPage />
                )}

                {page === "analytics" && (
                    <AnalyticsPage />
                )}

                {page === "model-comparison" && (
                    <ModelComparisonPage />
                )}

            </main>

        </div>
    );
}

export default AppLayout;