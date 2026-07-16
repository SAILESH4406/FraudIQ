function MetricsCard({ title, value }) {
    return (
        <div
            style={{
                background:"#1e1e1e",
                color:"white",
                padding:"20px",
                borderRadius:"10px",
                width:"220px"
            }}
        >
            <h3>{title}</h3>
            <h2>{value}</h2>
        </div>
    );
}

export default MetricsCard;