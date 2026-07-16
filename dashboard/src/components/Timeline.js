import React from "react";

function Timeline({ createdAt, updatedAt, status, updatedBy }) {
    return (
        <div>
            <div style={{ padding: "10px 0", borderBottom: "1px solid #2f3b4f" }}>
                <div>🟢 Case Created</div>
                <small>{createdAt ? new Date(createdAt).toLocaleString() : "-"}</small>
            </div>
            <div style={{ padding: "10px 0", borderBottom: "1px solid #2f3b4f" }}>
                <div>🟡 Last Update</div>
                <small>{updatedAt ? new Date(updatedAt).toLocaleString() : "-"}</small>
                <div style={{ marginTop: 4, color: "#7dd3fc" }}>Updated by {updatedBy || "System"}</div>
            </div>
            <div style={{ padding: "10px 0" }}>
                <div>🔵 Current Status</div>
                <b>{status}</b>
            </div>
        </div>
    );
}

export default Timeline;