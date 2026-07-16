import React, { useEffect, useState } from "react";

import CasesTable from "../components/CasesTable";

import { getCases } from "../api";

function CasesPage() {

    const [cases, setCases] = useState([]);
    const [page, setPage] = useState(1);

    const CASES_PER_PAGE = 10;

    async function load() {

        const data = await getCases();

        setCases(data);

    }

    useEffect(() => {

        load();

        const interval = setInterval(load, 30000);

        return () => clearInterval(interval);

    }, []);

    return (
        <main className="page">

            <h1 style={{ marginTop: 0 }}>Investigation Console</h1>
            <p style={{ color: "#94a3b8" }}>Review alerts, document findings, and send verified labels to retraining.</p>

            <CasesTable
                cases={cases}
                page={page}
                setPage={setPage}
            />

        </main>
    );
}

export default CasesPage;
