import React, { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastContext = createContext(null);
let idCounter = 0;

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const timers = useRef({});

    const dismiss = useCallback((id) => {
        setToasts((current) => current.filter((t) => t.id !== id));
        clearTimeout(timers.current[id]);
        delete timers.current[id];
    }, []);

    const showToast = useCallback((message, type = "success", duration = 3000) => {
        const id = ++idCounter;
        setToasts((current) => [...current, { id, message, type }]);
        timers.current[id] = setTimeout(() => dismiss(id), duration);
        return id;
    }, [dismiss]);

    return (
        <ToastContext.Provider value={{ showToast, dismiss }}>
            {children}
            <style>{`@keyframes toast-in { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }`}</style>
            <div style={containerStyle}>
                {toasts.map((t) => (
                    <div key={t.id} style={{ ...toastStyle, ...typeStyle[t.type] }} onClick={() => dismiss(t.id)}>
                        {t.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast must be used inside a ToastProvider");
    return ctx;
}

const containerStyle = {
    position: "fixed", top: 20, right: 20, zIndex: 99999,
    display: "flex", flexDirection: "column", gap: 10,
};

const toastStyle = {
    minWidth: 240, maxWidth: 360, padding: "12px 16px", borderRadius: 10,
    color: "white", fontSize: 14, fontWeight: 600,
    boxShadow: "0 8px 24px rgba(0,0,0,0.35)", cursor: "pointer",
    animation: "toast-in 0.2s ease-out",
};

const typeStyle = {
    success: { background: "#1b7a3d", border: "1px solid #2fa85c" },
    error: { background: "#b91c1c", border: "1px solid #ef4444" },
    info: { background: "#1d4ed8", border: "1px solid #3b82f6" },
};