import { Cell, Legend, Pie, PieChart, Tooltip } from "recharts";

function ResolutionPieChart({ analytics }) {
    const data = [
        { name: "Fraud", value: analytics.fraud_cases, color: "#ef4444" },
        { name: "Legit", value: analytics.legit_cases, color: "#22c55e" },
        { name: "Open", value: analytics.open_cases, color: "#f59e0b" },
    ].filter((item) => item.value > 0);

    return (
        <div style={{ background: "#1b1b1b", padding: 20, borderRadius: 12 }}>
            <h3>Case Outcomes</h3>
            {data.length ? <PieChart width={330} height={320}>
                <Pie data={data} dataKey="value" nameKey="name" outerRadius={105} label>
                    {data.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip /><Legend />
            </PieChart> : <p style={{ color: "#94a3b8" }}>No resolved cases yet.</p>}
        </div>
    );
}

export default ResolutionPieChart;
