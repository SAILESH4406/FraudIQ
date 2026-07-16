import {
    PieChart,
    Pie,
    Cell,
    Tooltip
} from "recharts";

function RiskChart({ metrics }) {

    const data = [

        {
            name:"High",
            value:
                metrics.high_risk_cases || 0
        },

        {
            name:"Medium",
            value:578
        },

        {
            name:"Low",
            value:
                metrics.total_cases -
                (metrics.high_risk_cases || 0) -
                578
        }
    ];

    const COLORS = [

        "#ff4d4d",
        "#ffae42",
        "#28a745"
    ];

    return (

        <div>

            <h2>
                Risk Distribution
            </h2>

            <PieChart
                width={350}
                height={300}
            >

                <Pie
                    data={data}
                    dataKey="value"
                    outerRadius={100}
                >

                    {
                        data.map(
                            (entry,index)=>(

                            <Cell
                                key={index}
                                fill={
                                    COLORS[index]
                                }
                            />

                        ))
                    }

                </Pie>

                <Tooltip/>

            </PieChart>

        </div>
    );
}

export default RiskChart;