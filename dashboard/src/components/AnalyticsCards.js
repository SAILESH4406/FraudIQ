function AnalyticsCards({ analytics }) {
const cards = [
{
label: "Confirmed Fraud",
value: analytics.fraud_cases || 0,
detail: "Fraud resolutions",
},
{
label: "Legitimate Cases",
value: analytics.legit_cases || 0,
detail: "Legitimate resolutions",
},
{
label: "Average Risk",
value: Number(
analytics.average_risk_score || 0
).toFixed(1),
detail: "Average case risk",
},
{
label: "Total Resolved",
value:
(analytics.fraud_cases || 0) +
(analytics.legit_cases || 0),
detail: "Resolved investigations",
},
];


return (
    <section className="analytics-cards">
        {cards.map((card) => (
            <article
                className="analytics-card"
                key={card.label}
            >
                <span>{card.label}</span>

                <strong>
                    {card.value}
                </strong>

                <small>
                    {card.detail}
                </small>
            </article>
        ))}
    </section>
);


}

export default AnalyticsCards;
