import React, { useMemo, useState } from "react";

import SeverityBadge from "./SeverityBadge";
import PriorityBadge from "./PriorityBadge";
import RiskBreakdown from "./RiskBreakdown";
import RiskMeter from "./RiskMeter";
import Timeline from "./Timeline";

import {
    assignCase,
    saveNotes,
    resolveCase as saveResolution
} from "../api";

import { useToast } from "./Toast";


function Section({ title, children }) {

    return (

        <section className="case-details-section">

            <h3 className="case-details-section-title">
                {title}
            </h3>

            {children}

        </section>

    );

}


function InfoRow({ label, value }) {

    return (

        <div className="case-info-row">

            <strong>
                {label}
            </strong>

            <span>
                {value ?? "-"}
            </span>

        </div>

    );

}


function CaseDetails({
    caseData,
    onResolved,
    onClose
}) {

    const { showToast } = useToast();

    const [analyst, setAnalyst] = useState(
        caseData?.assigned_to || ""
    );

    const [notes, setNotes] = useState(
        caseData?.notes || ""
    );

    const [busyAction, setBusyAction] = useState("");

    const [localResolution, setLocalResolution] =
        useState(
            caseData?.resolution || null
        );

    const [localStatus, setLocalStatus] =
        useState(
            caseData?.status || "OPEN"
        );


    const history = useMemo(

        () => (

            caseData?.audit_log ||
            caseData?.history ||
            []

        )
            .slice()
            .reverse(),

        [caseData]

    );


    async function handleAssign() {

        try {

            setBusyAction("assign");

            await assignCase(
                caseData.case_id,
                analyst
            );

            showToast(
                "Case assigned successfully",
                "success"
            );

        }

        catch (error) {

            console.error(error);

            showToast(
                "Unable to assign case",
                "error"
            );

        }

        finally {

            setBusyAction("");

        }

    }


    async function handleNotes() {

        try {

            setBusyAction("notes");

            await saveNotes(
                caseData.case_id,
                notes
            );

            showToast(
                "Notes saved successfully",
                "success"
            );

        }

        catch (error) {

            console.error(error);

            showToast(
                "Unable to save notes",
                "error"
            );

        }

        finally {

            setBusyAction("");

        }

    }


    async function handleResolution(result) {

        const previousResolution =
            localResolution;

        const previousStatus =
            localStatus;


        try {

            setBusyAction(
                result.toLowerCase()
            );


            /*
             * Optimistic UI update.
             * The workspace immediately reflects
             * the analyst's decision.
             */

            setLocalResolution(result);

            setLocalStatus("CLOSED");


            await saveResolution(
                caseData.case_id,
                result
            );


            showToast(
                `Marked as ${result.replace(
                    "_",
                    " "
                )}`,

                "success"
            );


            if (onResolved) {

                onResolved(
                    caseData.case_id,
                    result
                );

            }


            setTimeout(() => {

                if (onClose) {

                    onClose();

                }

            }, 600);

        }

        catch (error) {

            console.error(error);


            setLocalResolution(
                previousResolution
            );

            setLocalStatus(
                previousStatus
            );


            showToast(
                "Unable to update resolution",
                "error"
            );

        }

        finally {

            setBusyAction("");

        }

    }


    if (!caseData) {

        return null;

    }


    return (

        <div className="case-details">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="case-details-header">

                <div>

                    <p className="eyebrow">
                        INVESTIGATION WORKSPACE
                    </p>

                    <h2>
                        Investigation Workspace
                    </h2>

                    <p className="case-details-subtitle">

                        Complete the workflow, document findings,
                        and preserve analyst accountability.

                    </p>

                </div>


                <div className="case-details-header-actions">

                    <SeverityBadge
                        severity={caseData.severity}
                    />

                    <PriorityBadge
                        priority={caseData.priority}
                    />


                    {onClose && (

                        <button
                            className="case-details-close"
                            onClick={onClose}
                            aria-label="Close case details"
                        >
                            ✕
                        </button>

                    )}

                </div>

            </div>


            {/* =================================================
                INVESTIGATION SUMMARY
            ================================================= */}

            <Section title="Investigation Summary">

                <InfoRow
                    label="Case ID"
                    value={caseData.case_id}
                />

                <InfoRow
                    label="Transaction ID"
                    value={caseData.transaction_id}
                />

                <InfoRow
                    label="Risk Score"
                    value={caseData.risk_score}
                />

                <InfoRow
                    label="Status"
                    value={localStatus}
                />

                <InfoRow
                    label="Resolution"
                    value={
                        localResolution ||
                        "Pending"
                    }
                />

                <InfoRow
                    label="Assigned Analyst"
                    value={
                        caseData.assigned_to ||
                        "Unassigned"
                    }
                />

                <InfoRow
                    label="Last Updated By"
                    value={
                        caseData.updated_by ||
                        "System"
                    }
                />

                <InfoRow
                    label="Updated At"
                    value={
                        caseData.updated_at
                            ? new Date(
                                caseData.updated_at
                            ).toLocaleString()
                            : "-"
                    }
                />

            </Section>


            {/* =================================================
                TRANSACTION INFORMATION
            ================================================= */}

            <Section title="Transaction Information">

                <InfoRow
                    label="User ID"
                    value={caseData.user_id}
                />

                <InfoRow
                    label="Merchant"
                    value={caseData.merchant}
                />

                <InfoRow
                    label="Amount"
                    value={`₹${Number(
                        caseData.amount || 0
                    ).toLocaleString()}`}
                />


                <div className="case-action-block">

                    <label>
                        Assign to Analyst
                    </label>

                    <input
                        value={analyst}
                        onChange={(e) =>
                            setAnalyst(
                                e.target.value
                            )
                        }
                        placeholder="Enter analyst name"
                    />

                    <button
                        disabled={
                            busyAction === "assign"
                        }
                        onClick={handleAssign}
                    >

                        {busyAction === "assign"
                            ? "Assigning..."
                            : "Assign Case"}

                    </button>

                </div>

            </Section>


            {/* =================================================
                TIMELINE
            ================================================= */}

            <Section title="Timeline">

                <Timeline
                    createdAt={
                        caseData.created_at
                    }

                    updatedAt={
                        caseData.updated_at
                    }

                    status={localStatus}

                    updatedBy={
                        caseData.updated_by
                    }

                />

            </Section>


            {/* =================================================
                RISK BREAKDOWN
            ================================================= */}

            <Section title="Risk Breakdown">

                <RiskMeter
                    score={
                        caseData.risk_score
                    }
                />

                <RiskBreakdown
                    breakdown={
                        caseData.risk_breakdown
                    }
                />

            </Section>


            {/* =================================================
                ANALYST NOTES
            ================================================= */}

            <Section title="Analyst Notes">

                <textarea
                    value={notes}
                    onChange={(e) =>
                        setNotes(
                            e.target.value
                        )
                    }
                    rows={6}
                    className="case-notes-input"
                    placeholder="Document your investigation findings..."
                />

                <button
                    disabled={
                        localStatus === "CLOSED" ||
                        busyAction === "notes"
                    }
                    onClick={handleNotes}
                    className="case-secondary-action"
                >

                    {busyAction === "notes"
                        ? "Saving..."
                        : "Save Notes"}

                </button>

            </Section>


            {/* =================================================
                RESOLUTION
            ================================================= */}

            <Section title="Resolution & Workflow">

                <div className="resolution-actions">

                    <button
                        disabled={
                            localStatus === "CLOSED" ||
                            busyAction === "fraud"
                        }

                        onClick={() =>
                            handleResolution(
                                "FRAUD"
                            )
                        }

                        className="resolution-button fraud"
                    >

                        {busyAction === "fraud"
                            ? "Updating..."
                            : "Mark Fraud"}

                    </button>


                    <button
                        disabled={
                            localStatus === "CLOSED" ||
                            busyAction === "legit"
                        }

                        onClick={() =>
                            handleResolution(
                                "LEGIT"
                            )
                        }

                        className="resolution-button legit"
                    >

                        {busyAction === "legit"
                            ? "Updating..."
                            : "Mark Legit"}

                    </button>


                    <button
                        disabled={
                            localStatus === "CLOSED" ||
                            busyAction ===
                                "false_positive"
                        }

                        onClick={() =>
                            handleResolution(
                                "FALSE_POSITIVE"
                            )
                        }

                        className="resolution-button false-positive"
                    >

                        {busyAction ===
                        "false_positive"
                            ? "Updating..."
                            : "False Positive"}

                    </button>


                    <button
                        disabled={
                            localStatus === "CLOSED" ||
                            busyAction ===
                                "pending_review"
                        }

                        onClick={() =>
                            handleResolution(
                                "PENDING_REVIEW"
                            )
                        }

                        className="resolution-button pending"
                    >

                        {busyAction ===
                        "pending_review"
                            ? "Updating..."
                            : "Pending Review"}

                    </button>

                </div>

            </Section>


            {/* =================================================
                AUDIT LOG
            ================================================= */}

            <Section title="Audit Log">

                {history.length > 0 ? (

                    history.map(
                        (entry, index) => (

                            <div
                                className="audit-entry"
                                key={`${entry.timestamp}-${index}`}
                            >

                                <div className="audit-entry-header">

                                    <strong>
                                        {entry.action ||
                                            "Updated"}
                                    </strong>

                                    <span>
                                        {entry.timestamp
                                            ? new Date(
                                                entry.timestamp
                                            ).toLocaleString()
                                            : "-"}
                                    </span>

                                </div>


                                <div className="audit-details">

                                    {entry.details ||
                                        "No details available"}

                                </div>


                                <div className="audit-actor">

                                    By{" "}
                                    {entry.actor ||
                                        "System"}

                                </div>

                            </div>

                        )
                    )

                ) : (

                    <p className="muted">
                        No activity recorded yet.
                    </p>

                )}

            </Section>

        </div>

    );

}


export default CaseDetails;