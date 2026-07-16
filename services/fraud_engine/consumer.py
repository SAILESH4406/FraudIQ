import json
import joblib
import pandas as pd
import os

from kafka import KafkaConsumer, KafkaProducer

BASE_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(__file__)
    )
)

xgb_model = joblib.load(
    os.path.join(
        BASE_DIR,
        "models",
        "xgb.pkl"
    )
)

iso_model = joblib.load(
    os.path.join(
        BASE_DIR,
        "models",
        "iso.pkl"
    )
)

consumer = KafkaConsumer(
    "profile_enriched_transactions",
    bootstrap_servers="localhost:9092",
    auto_offset_reset="latest",
    value_deserializer=lambda m: json.loads(
        m.decode("utf-8")
    )
)

producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    value_serializer=lambda v: json.dumps(v).encode("utf-8")
)

print("Fraud Engine Started...")


for message in consumer:

    txn = message.value

    avg_amount = float(
        txn.get(
            "user_avg_amount",
            txn["amount"]
        )
    )

    transaction_count = float(
        txn.get(
            "transaction_count",
            1
        )
    )

    total_amount = float(
        txn.get(
            "user_total_amount",
            avg_amount * transaction_count
        )
    )

    num_merchants = float(
        txn.get(
            "trusted_merchants_count",
            len(
                txn.get(
                    "trusted_merchants",
                    []
                )
            )
        )
    )

    spend_velocity = (
        total_amount /
        (transaction_count + 1)
    )

    merchant_diversity = num_merchants

    risk_proxy = (
        avg_amount /
        (spend_velocity + 1)
    )

    X = pd.DataFrame([{

        "avg_amount": avg_amount,

        "transaction_count": transaction_count,

        "total_amount": total_amount,

        "num_merchants": num_merchants,

        "spend_velocity": spend_velocity,

        "merchant_diversity": merchant_diversity,

        "risk_proxy": risk_proxy

    }])

    try:

        xgb_prob = float(
            xgb_model.predict_proba(X)[0][1]
        )

    except Exception as e:

        print(e)

        xgb_prob = 0

    try:

        raw = float(
            iso_model.decision_function(X)[0]
        )

        iso_score = max(
            0,
            min(
                1,
                0.5 - raw
            )
        )

    except Exception as e:

        print(e)

        iso_score = 0

    txn["xgb_probability"] = xgb_prob

    txn["isolation_score"] = iso_score

    producer.send(
        "fraud_scores",
        txn
    )

    print(
        f"[ML] "
        f"user={txn['user_id']} "
        f"xgb={xgb_prob:.2f} "
        f"iso={iso_score:.2f}"
    )