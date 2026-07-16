const API_URL = "http://127.0.0.1:8000";


function getAuthHeaders() {

    const token =
        localStorage.getItem("fraudiq_token") ||
        localStorage.getItem("token");

    return token
        ? {
            Authorization: `Bearer ${token}`
        }
        : {};
}


async function request(path, options = {}) {

    const res = await fetch(`${API_URL}${path}`, {

        ...options,

        headers: {

            ...(options.headers || {}),

            ...getAuthHeaders(),

        },

    });


    const data = await res.json().catch(() => ({}));


    if (!res.ok) {

        if (res.status === 401) {

            localStorage.removeItem("fraudiq_user");
            localStorage.removeItem("fraudiq_token");
            localStorage.removeItem("token");

            window.location.reload();

        }

        throw new Error(data.detail || "Request failed");

    }


    return data;

}


/* =========================================================
   DASHBOARD
========================================================= */

export async function getDashboard() {

    return request("/dashboard");

}


export async function getMetrics() {

    return request("/metrics");

}


/* =========================================================
   INVESTIGATION CASES
========================================================= */

export async function getCases() {

    return request("/cases?limit=50&skip=0");

}


export async function getCase(caseId) {

    return request(`/cases/${caseId}`);

}


export async function assignCase(caseId, analyst) {

    return request(`/cases/${caseId}/assign`, {

        method: "PUT",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(analyst)

    });

}


export async function saveNotes(caseId, notes) {

    return request(`/cases/${caseId}/notes`, {

        method: "PUT",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify(notes)

    });

}


export async function resolveCase(caseId, resolution) {
    return request(`/cases/${caseId}/resolution`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(resolution)
    });
}


/* =========================================================
   PROFILES
========================================================= */

export async function getProfiles(
    limit = 20,
    skip = 0,
    filters = {}
) {
    const params = new URLSearchParams();

    params.set("limit", limit);
    params.set("skip", skip);

    if (filters.user_id !== undefined && filters.user_id !== "") {
        params.set("user_id", filters.user_id);
    }

    if (filters.merchant !== undefined && filters.merchant !== "") {
        params.set("merchant", filters.merchant);
    }

    if (filters.min_risk !== undefined && filters.min_risk !== "") {
        params.set("min_risk", filters.min_risk);
    }

    if (filters.max_risk !== undefined && filters.max_risk !== "") {
        params.set("max_risk", filters.max_risk);
    }

    if (
        filters.min_transactions !== undefined &&
        filters.min_transactions !== ""
    ) {
        params.set(
            "min_transactions",
            filters.min_transactions
        );
    }

    if (filters.fraud_only === true) {
        params.set("fraud_only", "true");
    }

    if (filters.sort_by !== undefined && filters.sort_by !== "") {
        params.set("sort_by", filters.sort_by);
    }

    return request(
        `/profiles?${params.toString()}`
    );
}

/* =========================================================
   ANALYTICS
========================================================= */

export async function getAnalytics() {

    return request("/analytics");

}


/* =========================================================
   MODEL MONITORING
========================================================= */

export async function getModelMetrics() {

    return request("/model-metrics");

}