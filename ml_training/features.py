def create_features(df):

    df["spend_velocity"] = df["total_amount"] / (df["transaction_count"] + 1)

    df["merchant_diversity"] = df["num_merchants"]

    df["risk_proxy"] = (
        df["avg_amount"] / (df["spend_velocity"] + 1)
    )

    return df