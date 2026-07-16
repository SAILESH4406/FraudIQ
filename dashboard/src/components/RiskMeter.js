import React from "react";

function RiskMeter({ score = 0 }) {

    let color = "#2ecc71";

    if (score >= 90)
        color = "#ff3b30";

    else if (score >= 75)
        color = "#ff9800";

    else if (score >= 45)
        color = "#f1c40f";

    return (

        <div style={{ marginBottom: 20 }}>

            <h4>Risk Score</h4>

            <div
                style={{
                    height: 18,
                    background: "#333",
                    borderRadius: 15,
                    overflow: "hidden"
                }}
            >

                <div
                    style={{
                        width: `${score}%`,
                        height: "100%",
                        background: color,
                        transition: ".4s"
                    }}
                />

            </div>

            <div
                style={{
                    marginTop: 8,
                    fontWeight: "bold"
                }}
            >
                {score}/100
            </div>

        </div>

    );

}

export default RiskMeter;