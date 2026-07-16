import React from "react";

function RiskBreakdown({ breakdown = {} }) {

    return (

        <div>

            <h3>Risk Breakdown</h3>

            {

                Object.entries(breakdown).map(

                    ([name, value]) => (

                        <div
                            key={name}
                            style={{
                                marginBottom: 15
                            }}
                        >

                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between"
                                }}
                            >

                                <span
                                    style={{
                                        textTransform: "capitalize"
                                    }}
                                >
                                    {name}
                                </span>

                                <b>{value}</b>

                            </div>

                            <div
                                style={{
                                    height: 8,
                                    background: "#333",
                                    borderRadius: 10
                                }}
                            >

                                <div
                                    style={{
                                        width: `${value}%`,
                                        background: "#4fc3f7",
                                        height: "100%",
                                        borderRadius: 10
                                    }}
                                />

                            </div>

                        </div>

                    )

                )

            }

        </div>

    );

}

export default RiskBreakdown;