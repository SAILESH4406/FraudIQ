import {
    LineChart,
    Line,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip
} from "recharts";

function CasesTimelineChart({ data }) {

    const chartData = data.map(item => ({
        date: item._id,
        cases: item.count
    }));

    return (

        <div
            style={{
                background: "#1b1b1b",
                padding: 20,
                borderRadius: 12
            }}
        >

            <h3>Cases Over Time</h3>

            <LineChart
                width={550}
                height={300}
                data={chartData}
            >

                <CartesianGrid stroke="#333" />

                <XAxis dataKey="date" />

                <YAxis />

                <Tooltip />

                <Line
                    type="monotone"
                    dataKey="cases"
                    stroke="#4dabf7"
                    strokeWidth={3}
                />

            </LineChart>

        </div>

    );

}

export default CasesTimelineChart;