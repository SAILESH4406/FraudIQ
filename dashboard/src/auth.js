const STORAGE_KEY = "fraudiq_user";
const API_URL = "http://127.0.0.1:8000";

async function request(path, options = {}) {
    const token = localStorage.getItem("fraudiq_token");
    const headers = { ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_URL}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.detail || "Request failed");
    }
    return data;
}

export async function login(username, password) {
    const data = await request("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    const user = { username: data.user.username, role: data.user.role.toLowerCase() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    localStorage.setItem("fraudiq_token", data.token);
    return user;
}

export async function signup(username, password, role) {
    const normalizedRole = role.toUpperCase();
    const data = await request("/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, role: normalizedRole }),
    });
    const user = { username: data.user.username, role: data.user.role.toLowerCase() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return user;
}

export function logout() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("fraudiq_token");
}

export function getCurrentUser() {
    const user = localStorage.getItem(STORAGE_KEY);
    if (!user) return null;
    return JSON.parse(user);
}

export function isLoggedIn() {
    return getCurrentUser() !== null;
}

export async function getMe() {
    return request("/auth/me");
}
