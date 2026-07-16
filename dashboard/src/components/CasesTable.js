import React, { useMemo, useState } from "react";
import CaseNotes from "./CaseNotes";
import CaseDetails from "./CaseDetails";
import SeverityBadge from "./SeverityBadge";
import PriorityBadge from "./PriorityBadge";
import { getCase, resolveCase as saveResolution } from "../api";

function CasesTable({ cases }) {
const CASES_PER_PAGE = 10;

const [page, setPage] = useState(1);

const [search, setSearch] = useState("");
const [filter, setFilter] = useState("ALL");
const [sortKey, setSortKey] = useState("created_at");
const [sortDirection, setSortDirection] = useState("desc");

const [selectedCase, setSelectedCase] = useState(null);
const [busyCase, setBusyCase] = useState(null);
const [overrides, setOverrides] = useState({});


// =========================
// RESOLVE CASE
// =========================

const resolveCase = async (caseId, resolution) => {
    try {
        setBusyCase(caseId);

        setOverrides((prev) => ({
            ...prev,
            [caseId]: {
                status: "CLOSED",
                resolution,
            },
        }));

        await saveResolution(caseId, resolution);

    } catch (err) {
        console.error(err);

        setOverrides((prev) => {
            const copy = { ...prev };
            delete copy[caseId];
            return copy;
        });

        alert("Unable to update resolution");

    } finally {
        setBusyCase(null);
    }
};


// =========================
// FILTER + SEARCH + SORT
// =========================

const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cases
        .filter((c) => {

            const haystack = [
                c.case_id,
                c.user_id,
                c.merchant,
                c.assigned_to,
                c.notes,
                c.status,
                c.resolution,
                c.severity,
                c.priority,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const searchMatch =
                !query ||
                haystack.includes(query);

            let filterMatch = true;

            if (filter === "OPEN") {
                filterMatch = c.status === "OPEN";
            }

            else if (filter === "CLOSED") {
                filterMatch = c.status === "CLOSED";
            }

            else if (filter === "FRAUD") {
                filterMatch = c.resolution === "FRAUD";
            }

            else if (filter === "LEGIT") {
                filterMatch = c.resolution === "LEGIT";
            }

            else if (filter === "FALSE_POSITIVE") {
                filterMatch =
                    c.resolution === "FALSE_POSITIVE";
            }

            else if (filter === "PENDING_REVIEW") {
                filterMatch =
                    c.resolution === "PENDING_REVIEW";
            }

            else if (filter === "CRITICAL") {
                filterMatch = c.severity === "CRITICAL";
            }

            else if (filter === "HIGH") {
                filterMatch = c.severity === "HIGH";
            }

            else if (filter === "MEDIUM") {
                filterMatch = c.severity === "MEDIUM";
            }

            else if (filter === "LOW") {
                filterMatch = c.severity === "LOW";
            }

            return searchMatch && filterMatch;
        })

        .sort((a, b) => {

            const direction =
                sortDirection === "asc"
                    ? 1
                    : -1;

            const valueA = a[sortKey] ?? "";
            const valueB = b[sortKey] ?? "";

            if (
                typeof valueA === "number" &&
                typeof valueB === "number"
            ) {
                return (
                    (valueA - valueB) *
                    direction
                );
            }

            return (
                String(valueA).localeCompare(
                    String(valueB)
                ) * direction
            );
        });

}, [
    cases,
    search,
    filter,
    sortDirection,
    sortKey,
]);


// =========================
// PAGINATION
// =========================

const totalPages = Math.max(
    1,
    Math.ceil(
        filteredCases.length /
        CASES_PER_PAGE
    )
);

const paginatedCases =
    filteredCases.slice(
        (page - 1) *
        CASES_PER_PAGE,

        page *
        CASES_PER_PAGE
    );


// Reset to first page whenever
// search/filter changes

React.useEffect(() => {
    setPage(1);
}, [search, filter]);


// =========================
// SORT
// =========================

const toggleSort = (key) => {

    if (sortKey === key) {

        setSortDirection(
            (current) =>
                current === "asc"
                    ? "desc"
                    : "asc"
        );

    } else {

        setSortKey(key);
        setSortDirection("asc");
    }
};


const renderSortArrow = (key) => {

    if (sortKey !== key) {
        return "";
    }

    return sortDirection === "asc"
        ? " ↑"
        : " ↓";
};


return (

    <div
        className="panel"
        style={{ marginTop: 24 }}
    >

        <div
            className="panel-header"
            style={{ marginBottom: 16 }}
        >

            <div>

                <h2
                    style={{
                        marginBottom: 4
                    }}
                >
                    Investigation Console
                </h2>

                <p>
                    Search, filter, sort,
                    and resolve cases
                    from one workspace.
                </p>

            </div>

        </div>


        {/* FILTERS */}

        <div
            style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                marginBottom: 16,
            }}
        >

            <input
                placeholder="Search case, user, merchant, analyst, note"
                value={search}
                onChange={(e) =>
                    setSearch(e.target.value)
                }
                style={{
                    maxWidth: 320
                }}
            />


            <select
                value={filter}
                onChange={(e) =>
                    setFilter(e.target.value)
                }
            >

                <option value="ALL">
                    All
                </option>

                <option value="OPEN">
                    Open
                </option>

                <option value="CLOSED">
                    Closed
                </option>

                <option value="FRAUD">
                    Fraud
                </option>

                <option value="LEGIT">
                    Legit
                </option>

                <option value="FALSE_POSITIVE">
                    False Positive
                </option>

                <option value="PENDING_REVIEW">
                    Pending Review
                </option>

                <option value="CRITICAL">
                    Critical
                </option>

                <option value="HIGH">
                    High
                </option>

                <option value="MEDIUM">
                    Medium
                </option>

                <option value="LOW">
                    Low
                </option>

            </select>


            <select
                value={sortKey}
                onChange={(e) =>
                    setSortKey(e.target.value)
                }
            >

                <option value="created_at">
                    Created At
                </option>

                <option value="risk_score">
                    Risk Score
                </option>

                <option value="severity">
                    Severity
                </option>

                <option value="priority">
                    Priority
                </option>

                <option value="status">
                    Status
                </option>

                <option value="assigned_to">
                    Assigned To
                </option>

            </select>


            <button
                onClick={() =>
                    setSortDirection(
                        (current) =>
                            current === "asc"
                                ? "desc"
                                : "asc"
                    )
                }
            >
                {sortDirection === "asc"
                    ? "Ascending"
                    : "Descending"}
            </button>

        </div>


        {/* TABLE */}

        <div
            style={{
                overflowX: "auto"
            }}
        >

            <table
                style={{
                    width: "100%",
                    borderCollapse:
                        "collapse",
                }}
            >

                <thead>

                    <tr>

                        <th
                            onClick={() =>
                                toggleSort(
                                    "case_id"
                                )
                            }
                            style={{
                                cursor: "pointer"
                            }}
                        >
                            Case
                            {renderSortArrow(
                                "case_id"
                            )}
                        </th>


                        <th
                            onClick={() =>
                                toggleSort(
                                    "user_id"
                                )
                            }
                            style={{
                                cursor: "pointer"
                            }}
                        >
                            User
                            {renderSortArrow(
                                "user_id"
                            )}
                        </th>


                        <th
                            onClick={() =>
                                toggleSort(
                                    "severity"
                                )
                            }
                            style={{
                                cursor: "pointer"
                            }}
                        >
                            Severity
                            {renderSortArrow(
                                "severity"
                            )}
                        </th>


                        <th
                            onClick={() =>
                                toggleSort(
                                    "priority"
                                )
                            }
                            style={{
                                cursor: "pointer"
                            }}
                        >
                            Priority
                            {renderSortArrow(
                                "priority"
                            )}
                        </th>


                        <th
                            onClick={() =>
                                toggleSort(
                                    "status"
                                )
                            }
                            style={{
                                cursor: "pointer"
                            }}
                        >
                            Status
                            {renderSortArrow(
                                "status"
                            )}
                        </th>


                        <th
                            onClick={() =>
                                toggleSort(
                                    "resolution"
                                )
                            }
                            style={{
                                cursor: "pointer"
                            }}
                        >
                            Resolution
                            {renderSortArrow(
                                "resolution"
                            )}
                        </th>


                        <th>
                            Analyst
                        </th>

                        <th>
                            Notes
                        </th>

                        <th>
                            Actions
                        </th>

                    </tr>

                </thead>


                <tbody>

                    {paginatedCases.map(
                        (c) => {

                            const locked =
                                c.locked ||
                                overrides[
                                    c.case_id
                                ]?.status ===
                                    "CLOSED";


                            const closed =
                                c.status ===
                                    "CLOSED" ||
                                overrides[
                                    c.case_id
                                ]?.status ===
                                    "CLOSED";


                            return (

                                <React.Fragment
                                    key={
                                        c.case_id
                                    }
                                >

                                    <tr
                                        onClick={async () => {

                                            if (
                                                selectedCase?.case_id ===
                                                c.case_id
                                            ) {

                                                setSelectedCase(
                                                    null
                                                );

                                                return;
                                            }

                                            try {

                                                const fullCase =
                                                    await getCase(
                                                        c.case_id
                                                    );

                                                setSelectedCase(
                                                    fullCase
                                                );

                                            } catch (
                                                error
                                            ) {

                                                console.error(
                                                    "Unable to load case",
                                                    error
                                                );

                                            }

                                        }}

                                        style={{
                                            opacity:
                                                closed
                                                    ? 0.6
                                                    : 1,

                                            background:
                                                closed
                                                    ? "rgba(40,40,40,.35)"
                                                    : "transparent",

                                            cursor:
                                                "pointer",
                                        }}
                                    >

                                        <td>
                                            {
                                                c.case_id
                                            }
                                        </td>

                                        <td>
                                            {
                                                c.user_id
                                            }
                                        </td>

                                        <td>
                                            <SeverityBadge
                                                severity={
                                                    c.severity
                                                }
                                            />
                                        </td>

                                        <td>
                                            <PriorityBadge
                                                priority={
                                                    c.priority
                                                }
                                            />
                                        </td>

                                        <td>

                                            {overrides[
                                                c.case_id
                                            ]?.status ||
                                                c.status}

                                            {locked && (

                                                <span
                                                    style={{
                                                        marginLeft:
                                                            8,

                                                        color:
                                                            "#ef4444",

                                                        fontWeight:
                                                            700,
                                                    }}
                                                >
                                                    🔒
                                                </span>

                                            )}

                                        </td>


                                        <td>
                                            {overrides[
                                                c.case_id
                                            ]?.resolution ||
                                                c.resolution ||
                                                "-"
                                            }
                                        </td>


                                        <td>

                                            <div>

                                                <div>
                                                    {
                                                        c.assigned_to ||
                                                        "Unassigned"
                                                    }
                                                </div>

                                                {c.resolved_by && (

                                                    <small
                                                        style={{
                                                            color:
                                                                "#888",
                                                        }}
                                                    >
                                                        Resolved by{" "}
                                                        {
                                                            c.resolved_by
                                                        }
                                                    </small>

                                                )}

                                            </div>

                                        </td>


                                        <td>
                                            <CaseNotes
                                                caseId={
                                                    c.case_id
                                                }
                                            />
                                        </td>


                                        <td>

                                            <div
                                                style={{
                                                    display:
                                                        "flex",

                                                    gap:
                                                        8,

                                                    flexWrap:
                                                        "wrap",
                                                }}
                                            >

                                                <button
                                                    disabled={
                                                        locked ||
                                                        busyCase !==
                                                            null
                                                    }
                                                    onClick={(
                                                        e
                                                    ) => {

                                                        e.stopPropagation();

                                                        resolveCase(
                                                            c.case_id,
                                                            "FRAUD"
                                                        );

                                                    }}
                                                >
                                                    Fraud
                                                </button>


                                                <button
                                                    disabled={
                                                        locked ||
                                                        busyCase !==
                                                            null
                                                    }
                                                    onClick={(
                                                        e
                                                    ) => {

                                                        e.stopPropagation();

                                                        resolveCase(
                                                            c.case_id,
                                                            "LEGIT"
                                                        );

                                                    }}
                                                >
                                                    Legit
                                                </button>


                                                <button
                                                    disabled={
                                                        locked ||
                                                        busyCase !==
                                                            null
                                                    }
                                                    onClick={(
                                                        e
                                                    ) => {

                                                        e.stopPropagation();

                                                        resolveCase(
                                                            c.case_id,
                                                            "FALSE_POSITIVE"
                                                        );

                                                    }}
                                                >
                                                    False Positive
                                                </button>


                                                <button
                                                    disabled={
                                                        locked ||
                                                        busyCase !==
                                                            null
                                                    }
                                                    onClick={(
                                                        e
                                                    ) => {

                                                        e.stopPropagation();

                                                        resolveCase(
                                                            c.case_id,
                                                            "PENDING_REVIEW"
                                                        );

                                                    }}
                                                >
                                                    Pending Review
                                                </button>

                                            </div>

                                        </td>

                                    </tr>


                                    {selectedCase?.case_id ===
                                        c.case_id && (

                                        <tr>

                                            <td
                                                colSpan="9"
                                            >

                                                <CaseDetails
                                                    caseData={
                                                        selectedCase
                                                    }

                                                    onClose={() =>
                                                        setSelectedCase(
                                                            null
                                                        )
                                                    }

                                                    onResolved={(
                                                        caseId,
                                                        resolution
                                                    ) => {

                                                        setOverrides(
                                                            (
                                                                prev
                                                            ) => ({
                                                                ...prev,

                                                                [caseId]:
                                                                    {
                                                                        status:
                                                                            "CLOSED",

                                                                        resolution,
                                                                    },
                                                            })
                                                        );


                                                        setSelectedCase(
                                                            (
                                                                prev
                                                            ) => {

                                                                if (
                                                                    prev &&
                                                                    prev.case_id ===
                                                                        caseId
                                                                ) {

                                                                    return {
                                                                        ...prev,

                                                                        status:
                                                                            "CLOSED",

                                                                        resolution,
                                                                    };

                                                                }

                                                                return prev;

                                                            }
                                                        );

                                                    }}
                                                />

                                            </td>

                                        </tr>

                                    )}

                                </React.Fragment>

                            );

                        }
                    )}

                </tbody>

            </table>

        </div>


        {/* PAGINATION */}

        <div
            style={{
                display:
                    "flex",

                justifyContent:
                    "center",

                alignItems:
                    "center",

                gap:
                    12,

                marginTop:
                    20,
            }}
        >

            <button
                disabled={
                    page === 1
                }
                onClick={() =>
                    setPage(
                        (current) =>
                            current - 1
                    )
                }
            >
                ← Previous
            </button>


            <span>
                Page {page} of {totalPages}
            </span>


            <button
                disabled={
                    page >=
                    totalPages
                }
                onClick={() =>
                    setPage(
                        (current) =>
                            current + 1
                    )
                }
            >
                Next →
            </button>

        </div>

    </div>

);

}

export default CasesTable;
