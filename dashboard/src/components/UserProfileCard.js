function getRiskLevel(profile) {
    const fraud = profile.fraud_cases || 0;
    const averageRisk = profile.average_risk || 0;

    if (averageRisk >= 58 || fraud >= 5) {
        return "HIGH";
    }

    if (averageRisk >= 32 || fraud >= 2) {
        return "MEDIUM";
    }

    return "LOW";
}

function UserProfileCard({ profile }) {
    const risk = getRiskLevel(profile);

    const riskClass = risk.toLowerCase();

    return (
        <article className="user-profile-card">

            <div className="profile-card-header">

                <div>
                    <p className="profile-card-eyebrow">
                        USER PROFILE
                    </p>

                    <h2>
                        User {profile.user_id}
                    </h2>
                </div>

                <span
                    className={`profile-risk-badge ${riskClass}`}
                >
                    {risk}
                </span>

            </div>


            <div className="profile-metrics">

                <div className="profile-metric">
                    <span>
                        Average Risk
                    </span>

                    <strong>
                        {Number(
                            profile.average_risk || 0
                        ).toFixed(1)}
                    </strong>
                </div>

                <div className="profile-metric">
                    <span>
                        Transactions
                    </span>

                    <strong>
                        {profile.transaction_count || 0}
                    </strong>
                </div>

                <div className="profile-metric">
                    <span>
                        Avg Spend
                    </span>

                    <strong>
                        ₹{Math.round(
                            profile.avg_amount || 0
                        )}
                    </strong>
                </div>

                <div className="profile-metric">
                    <span>
                        Fraud Cases
                    </span>

                    <strong className="danger-text">
                        {profile.fraud_cases || 0}
                    </strong>
                </div>

            </div>


            <section className="profile-section">

                <h3>
                    Spending Intelligence
                </h3>

                <div className="profile-detail-row">
                    <span>
                        Highest Spend
                    </span>

                    <strong>
                        ₹{Math.round(
                            profile.highest_amount || 0
                        )}
                    </strong>
                </div>

                <div className="profile-detail-row">
                    <span>
                        Known Merchants
                    </span>

                    <strong>
                        {profile.merchant_count || 0}
                    </strong>
                </div>

                <div className="profile-detail-row">
                    <span>
                        Legitimate Cases
                    </span>

                    <strong>
                        {profile.legit_cases || 0}
                    </strong>
                </div>

            </section>


            <section className="profile-section">

                <h3>
                    Trusted Merchants
                </h3>

                <div className="merchant-tags">

                    {(profile.trusted_merchants || [])
                        .map((merchant) => (
                            <span
                                key={merchant}
                                className="merchant-tag"
                            >
                                {merchant}
                            </span>
                        ))}

                </div>

                {(!profile.trusted_merchants ||
                    profile.trusted_merchants.length === 0) && (

                    <p className="profile-empty-text">
                        No trusted merchants recorded.
                    </p>

                )}

            </section>


            <div className="profile-last-seen">

                <span>
                    Last Seen
                </span>

                <strong>
                    {profile.last_seen
                        ? new Date(
                            profile.last_seen
                        ).toLocaleString()
                        : profile.last_merchant || "-"}
                </strong>

            </div>

        </article>
    );
}

export default UserProfileCard;