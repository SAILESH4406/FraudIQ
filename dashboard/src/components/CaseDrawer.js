import React from "react";

function Row({ label, value }) {
    return (
        <div className="drawer-info-row">
            <strong>{label}</strong>

            <span>
                {value ?? "-"}
            </span>
        </div>
    );
}

function CaseDrawer({ selectedCase, onClose }) {

    if (!selectedCase) return null;

    return (
        <div className="case-drawer">

            <div className="case-drawer-header">

                <h2>
                    Investigation Case
                </h2>

                <button
                    className="drawer-close-button"
                    onClick={onClose}
                >
                    ✕
                </button>

            </div>

            <div className="case-drawer-content">

                <Row
                    label="Case ID"
                    value={selectedCase.case_id}
                />

                <Row
                    label="User"
                    value={selectedCase.user_id}
                />

                <Row
                    label="Merchant"
                    value={selectedCase.merchant}
                />

                <Row
                    label="Amount"
                    value={`₹${Number(
                        selectedCase.amount || 0
                    ).toLocaleString()}`}
                />

                <Row
                    label="Risk Score"
                    value={selectedCase.risk_score}
                />

                <Row
                    label="Severity"
                    value={selectedCase.severity}
                />

                <Row
                    label="Priority"
                    value={selectedCase.priority}
                />

                <Row
                    label="Status"
                    value={selectedCase.status}
                />

                <h3 className="drawer-section-title">
                    Explanations
                </h3>

                {(selectedCase.explanations || []).map(
                    (explanation, index) => (

                        <div
                            className="drawer-explanation"
                            key={index}
                        >

                            <div>
                                {explanation.reason}
                            </div>

                            <strong>
                                +{explanation.points}
                            </strong>

                        </div>

                    )
                )}

            </div>

        </div>
    );
}

export default CaseDrawer;