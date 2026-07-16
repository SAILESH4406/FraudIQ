import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend
} from "recharts";

const COLORS = [
    "#52c41a",
    "#faad14",
    "#ff7a45",
    "#ff4d4f"
];

function SeverityPieChart({ data }) {

    const chartData = data.map(item => ({
        name: item._id,
        value: item.count
    }));

    return (

        <div
            style={{
                background: "#1b1b1b",
                padding: 20,
                borderRadius: 12
            }}
        >

            <h3>Severity Distribution</h3>

            <PieChart
                width={420}
                height={320}
            >

                <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={110}
                    label
                >

                    {
                        chartData.map((entry, index) => (

                            <Cell
                                key={index}
                                fill={
                                    COLORS[
                                        index % COLORS.length
                                    ]
                                }
                            />

                        ))
                    }

                </Pie>

                <Tooltip />

                <Legend />

            </PieChart>

        </div>

    );

}

export default SeverityPieChart;