import json
import os
import sys

from kafka import KafkaConsumer
from kafka import KafkaProducer


# --------------------------------------------------
# Project root
# --------------------------------------------------

ROOT = os.path.abspath(
    os.path.join(
        os.path.dirname(__file__),
        "..",
        "..",
    )
)

if ROOT not in sys.path:
    sys.path.insert(
        0,
        ROOT,
    )


# --------------------------------------------------
# Imports
# --------------------------------------------------

from database.mongodb.mongo_client import (
    profiles_collection,
)

from profile_engine import (
    update_profile,
)


# --------------------------------------------------
# Kafka Consumer
# --------------------------------------------------

consumer = KafkaConsumer(
    "transaction_features",

    bootstrap_servers=[
        "localhost:9092"
    ],

    group_id="profile-service",

    auto_offset_reset="earliest",

    enable_auto_commit=True,

    value_deserializer=lambda message: json.loads(
        message.decode(
            "utf-8"
        )
    ),
)


# --------------------------------------------------
# Kafka Producer
# --------------------------------------------------

producer = KafkaProducer(
    bootstrap_servers=[
        "localhost:9092"
    ],

    value_serializer=lambda value: json.dumps(
        value
    ).encode(
        "utf-8"
    ),
)


print(
    "Profile Intelligence Service Started..."
)

print(
    "Listening to topic: transaction_features"
)


# --------------------------------------------------
# Main Consumer Loop
# --------------------------------------------------

for message in consumer:

    try:

        txn = message.value

        user_id = txn.get(
            "user_id"
        )

        merchant = txn.get(
            "merchant"
        )

        if user_id is None:

            print(
                "[PROFILE ERROR] Transaction missing user_id"
            )

            continue

        # --------------------------------------------------
        # Load existing profile
        # --------------------------------------------------

        profile = profiles_collection.find_one(
            {
                "user_id": user_id
            }
        )

        if profile is None:

            profile = {
                "user_id": user_id,

                "transaction_count": 0,

                "total_amount": 0.0,

                "avg_amount": 0.0,

                "highest_amount": 0.0,

                "lowest_amount": float(
                    txn.get(
                        "amount",
                        0,
                    )
                ),

                "trusted_merchants": [],

                "merchant_count": 0,

                "fraud_cases": 0,

                "legit_cases": 0,

                "high_risk_cases": 0,
            }

        # --------------------------------------------------
        # Existing behavioural profile
        # --------------------------------------------------

        trusted_merchants = profile.get(
            "trusted_merchants",
            [],
        )

        if not isinstance(
            trusted_merchants,
            list,
        ):

            trusted_merchants = []

        # --------------------------------------------------
        # Enrich transaction BEFORE profile update
        # --------------------------------------------------

        txn["user_avg_amount"] = profile.get(
            "avg_amount",
            0,
        )

        txn["transaction_count"] = profile.get(
            "transaction_count",
            0,
        )

        txn["user_total_amount"] = profile.get(
            "total_amount",
            0,
        )

        txn["trusted_merchants_count"] = len(
            trusted_merchants
        )

        # This represents whether the merchant was
        # already known from the user's previous history.
        txn["known_merchant"] = (
            merchant in trusted_merchants
        )

        # --------------------------------------------------
        # Default behavioural features
        # --------------------------------------------------

        txn.setdefault(
            "known_location",
            True,
        )

        txn.setdefault(
            "new_device",
            False,
        )

        txn.setdefault(
            "velocity_count",
            1,
        )

        txn.setdefault(
            "failed_attempt_count",
            0,
        )

        txn.setdefault(
            "foreign_transaction",
            False,
        )

        txn.setdefault(
            "new_ip",
            False,
        )

        txn.setdefault(
            "impossible_travel",
            False,
        )

        # --------------------------------------------------
        # Update user profile
        # --------------------------------------------------

        profile = update_profile(
            profile,
            txn,
        )

        profiles_collection.update_one(
            {
                "user_id": user_id
            },

            {
                "$set": profile
            },

            upsert=True,
        )

        # --------------------------------------------------
        # Send enriched transaction onward
        # --------------------------------------------------

        producer.send(
            "profile_enriched_transactions",
            value=txn,
        )

        producer.flush()

        print(
            f"✓ Profile Updated :: "
            f"User {user_id} "
            f"| Merchant {merchant} "
            f"| Trusted Merchants: "
            f"{len(profile.get('trusted_merchants', []))}"
        )

    except Exception as error:

        print(
            f"[PROFILE SERVICE ERROR] {error}"
        )