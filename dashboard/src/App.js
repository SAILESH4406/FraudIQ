import { useState } from "react";

import AppLayout from "./AppLayout";
import { ToastProvider } from "./components/Toast";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

import { getCurrentUser } from "./auth";

function App() {

    const [screen, setScreen] = useState(() => {
        return getCurrentUser()
            ? "app"
            : "landing";
    });

    const [user, setUser] = useState(() => {
        return getCurrentUser();
    });

    function handleLoginSuccess(userData) {
        setUser(userData);
        setScreen("app");
    }

    function handleLogout() {
        setUser(null);
        setScreen("landing");
    }

    if (screen === "landing") {
        return (
            <Landing
                onLogin={() => setScreen("login")}
            />
        );
    }

    if (screen === "login") {
        return (
            <Login
                onSuccess={handleLoginSuccess}
                onSignup={() => setScreen("signup")}
            />
        );
    }

    if (screen === "signup") {
        return (
            <Signup
                onSuccess={handleLoginSuccess}
                onLogin={() => setScreen("login")}
            />
        );
    }

    return (
        <ToastProvider>
            <AppLayout
                user={user}
                onLogout={handleLogout}
            />
        </ToastProvider>
    );
}

export default App;