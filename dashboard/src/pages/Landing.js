function Landing({ onLogin }) {

    return (

        <div
            style={{
                background: "#0f172a",
                color: "white",
                height: "100vh",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center"
            }}
        >

            <h1 style={{ fontSize: "48px" }}>
                🛡 Fraud IQ
            </h1>

            <h2>
                Enterprise Fraud Intelligence Platform
            </h2>

            <p
                style={{
                    color: "#94a3b8",
                    marginTop: "10px"
                }}
            >
                Kafka • MongoDB • XGBoost • Isolation Forest • Real-Time Risk Engine
            </p>

            <button
                onClick={onLogin}
                style={{
                    marginTop: "40px",
                    padding: "15px 40px",
                    borderRadius: "8px",
                    fontSize: "18px",
                    cursor: "pointer"
                }}
            >
                LOGIN
            </button>

        </div>

    );

}

export default Landing;