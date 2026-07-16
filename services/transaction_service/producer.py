"""Fixed-size scenario-based banking transaction simulator."""

import argparse
import json
import random
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from faker import Faker
from kafka import KafkaProducer


KAFKA_SERVER = "localhost:9092"
TOPIC_NAME = "transactions"


MERCHANTS = [
    "Amazon",
    "Flipkart",
    "Myntra",
    "Swiggy",
    "Zomato",
    "Uber",
    "Netflix",
]

CARD_TEST_MERCHANTS = [
    "MicroDonate.org",
    "TestPay1",
    "PennyStore",
    "QuickCheck",
    "TinyGoods",
]

DISPUTE_MERCHANTS = [
    "QuickCash",
    "RefundKing",
    "ElectroMart",
    "FastDeals",
]

UNFAMILIAR_MERCHANTS = [
    "ElectroMart",
    "QuickCash",
    "CryptoPay",
    "Global Gadgets",
    "TravelHub",
]

CRYPTO_MERCHANTS = [
    "CoinBase",
    "Binance",
    "CryptoX",
]

CITIES = [
    "Bangalore",
    "Mumbai",
    "Delhi",
    "Chennai",
    "Hyderabad",
    "Kolkata",
    "Pune",
]

DEVICES = [
    "Android",
    "iPhone",
    "Web",
]

PAYMENT_METHODS = [
    "Card",
    "UPI",
    "NetBanking",
    "Wallet",
]

MULE_TRANSFER_LABEL = "External Transfer"


SCENARIO_RISK = {
    "Normal Customer": "LOW",
    "Salary Day": "LOW",
    "Merchant Abuse": "MEDIUM",
    "Card Testing": "MEDIUM",
    "Money Mule": "HIGH",
    "Account Takeover": "CRITICAL",
    "Stolen Card": "CRITICAL",
    "Crypto Laundering": "CRITICAL",
}


SCENARIOS_BY_RISK = {
    "LOW": [
        "Normal Customer",
        "Salary Day",
    ],
    "MEDIUM": [
        "Merchant Abuse",
        "Card Testing",
    ],
    "HIGH": [
        "Money Mule",
    ],
    "CRITICAL": [
        "Account Takeover",
        "Stolen Card",
        "Crypto Laundering",
    ],
}


def build_user_profiles(rng: random.Random) -> List[Dict[str, Any]]:
    profiles = []

    for user_id in range(1001, 1026):
        profiles.append(
            {
                "user_id": user_id,
                "home_city": rng.choice(CITIES),
                "avg_spend": round(rng.uniform(900, 7000), 2),
                "preferred_merchants": [
                    rng.choice(MERCHANTS),
                    rng.choice(MERCHANTS),
                    rng.choice(MERCHANTS),
                ],
                "preferred_device": rng.choice(DEVICES),
                "preferred_payment_method": rng.choice(
                    PAYMENT_METHODS
                ),
            }
        )

    return profiles


def build_base_signals() -> Dict[str, Any]:
    return {
        "known_location": True,
        "new_device": False,
        "new_ip": False,
        "is_foreign": False,
        "foreign_transaction": False,
        "impossible_travel": False,
        "velocity_count": 1,
        "failed_attempt_count": 0,
    }


def build_transaction(
    index: int,
    scenario: str,
    fake: Faker,
    rng: random.Random,
    profiles: List[Dict[str, Any]],
    user_state: Dict[int, Dict[str, Any]],
) -> Dict[str, Any]:

    profile = profiles[index % len(profiles)]

    user_id = profile["user_id"]

    if user_id not in user_state:
        user_state[user_id] = {
            "last_location": profile["home_city"],
            "last_timestamp": (
                datetime.now(timezone.utc)
                - timedelta(minutes=30)
            ),
            "last_device": profile["preferred_device"],
            "last_payment_method": profile[
                "preferred_payment_method"
            ],
        }

    state = user_state[user_id]

    merchant = rng.choice(
        profile["preferred_merchants"]
    )

    location = profile["home_city"]

    device = profile["preferred_device"]

    payment_method = profile[
        "preferred_payment_method"
    ]

    amount = round(
        profile["avg_spend"]
        * rng.uniform(0.8, 1.2),
        2,
    )

    timestamp = (
        state["last_timestamp"]
        + timedelta(minutes=rng.randint(5, 20))
    )

    now = datetime.now(timezone.utc)

    if timestamp > now:
        timestamp = now

    transaction_type = "debit"

    known_merchant = True

    signals = build_base_signals()

    if scenario == "Normal Customer":
        pass

    elif scenario == "Salary Day":
        merchant = "Company Payroll"
        amount = round(
            profile["avg_spend"]
            * rng.uniform(12.0, 24.0),
            2,
        )
        transaction_type = "credit"
        payment_method = "NetBanking"

    elif scenario == "Merchant Abuse":
        merchant = rng.choice(
            DISPUTE_MERCHANTS
        )
        amount = round(
            profile["avg_spend"]
            * rng.uniform(0.5, 1.5),
            2,
        )
        known_merchant = False
        signals["failed_attempt_count"] = rng.randint(
            3,
            6,
        )

    elif scenario == "Card Testing":
        merchant = rng.choice(
            CARD_TEST_MERCHANTS
        )
        amount = round(
            rng.uniform(10, 500),
            2,
        )
        known_merchant = False
        device = "Web"
        signals["new_device"] = True
        signals["velocity_count"] = rng.randint(
            3,
            5,
        )
        signals["velocity_window_seconds"] = 15

    elif scenario == "Money Mule":
        merchant = MULE_TRANSFER_LABEL
        amount = round(
            profile["avg_spend"]
            * rng.uniform(6.0, 15.0),
            2,
        )
        known_merchant = False
        payment_method = "NetBanking"
        signals["new_ip"] = True
        signals["velocity_count"] = 2
        signals["velocity_window_seconds"] = 15

    elif scenario == "Account Takeover":
        merchant = rng.choice(
            UNFAMILIAR_MERCHANTS
        )
        location = "London"
        device = "Web"
        payment_method = "Card"
        amount = round(
            profile["avg_spend"]
            * rng.uniform(10.0, 24.0),
            2,
        )
        known_merchant = False
        signals["new_device"] = True
        signals["new_ip"] = True
        signals["known_location"] = False
        signals["is_foreign"] = True
        signals["foreign_transaction"] = True

    elif scenario == "Stolen Card":
        merchant = rng.choice(
            UNFAMILIAR_MERCHANTS
        )
        location = "London"
        timestamp = (
            state["last_timestamp"]
            + timedelta(minutes=2)
        )
        amount = round(
            profile["avg_spend"]
            * rng.uniform(5.0, 12.0),
            2,
        )
        known_merchant = False
        signals["is_foreign"] = True
        signals["foreign_transaction"] = True
        signals["impossible_travel"] = True
        signals["known_location"] = False

    elif scenario == "Crypto Laundering":
        merchant = rng.choice(
            CRYPTO_MERCHANTS
        )
        device = "Web"
        payment_method = "Card"
        amount = round(
            profile["avg_spend"]
            * rng.uniform(8.0, 20.0),
            2,
        )
        known_merchant = False
        signals["new_ip"] = True
        signals["new_device"] = True

    transaction = {
        "transaction_id": fake.uuid4(),
        "user_id": user_id,
        "amount": round(amount, 2),
        "merchant": merchant,
        "timestamp": timestamp.isoformat(),
        "scenario": scenario,
        "risk_level": SCENARIO_RISK[scenario],
        "location": location,
        "device": device,
        "payment_method": payment_method,
        "known_merchant": known_merchant,
        "transaction_type": transaction_type,
        "country": (
            "India"
            if location != "London"
            else "United Kingdom"
        ),
        **signals,
    }

    state["last_location"] = location
    state["last_timestamp"] = timestamp
    state["last_device"] = device
    state["last_payment_method"] = payment_method

    return transaction


def generate_batch(
    count: int,
    fake: Faker,
    rng: random.Random,
    profiles: List[Dict[str, Any]],
    user_state: Dict[int, Dict[str, Any]],
) -> List[Dict[str, Any]]:

    low_count = int(count * 0.60)
    medium_count = int(count * 0.20)
    high_count = int(count * 0.10)

    critical_count = (
        count
        - low_count
        - medium_count
        - high_count
    )

    scenarios = []

    for _ in range(low_count):
        scenarios.append(
            rng.choice(
                SCENARIOS_BY_RISK["LOW"]
            )
        )

    for _ in range(medium_count):
        scenarios.append(
            rng.choice(
                SCENARIOS_BY_RISK["MEDIUM"]
            )
        )

    for _ in range(high_count):
        scenarios.append(
            rng.choice(
                SCENARIOS_BY_RISK["HIGH"]
            )
        )

    for _ in range(critical_count):
        scenarios.append(
            rng.choice(
                SCENARIOS_BY_RISK["CRITICAL"]
            )
        )

    rng.shuffle(scenarios)

    transactions = []

    for index, scenario in enumerate(scenarios):
        transactions.append(
            build_transaction(
                index=index,
                scenario=scenario,
                fake=fake,
                rng=rng,
                profiles=profiles,
                user_state=user_state,
            )
        )

    return transactions


def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--count",
        type=int,
        default=50,
    )

    parser.add_argument(
        "--delay",
        type=float,
        default=0.05,
    )

    args = parser.parse_args()

    if args.count < 1:
        raise SystemExit(
            "Count must be at least 1."
        )

    if args.count > 5000:
        raise SystemExit(
            "Count cannot exceed 5000."
        )

    fake = Faker()

    rng = random.Random(42)

    fake.seed_instance(42)

    profiles = build_user_profiles(rng)

    user_state = {}

    producer = KafkaProducer(
        bootstrap_servers=KAFKA_SERVER,
        value_serializer=lambda value: json.dumps(
            value
        ).encode("utf-8"),
    )

    risk_counts = {
        "LOW": 0,
        "MEDIUM": 0,
        "HIGH": 0,
        "CRITICAL": 0,
    }

    emitted = 0

    try:

        transactions = generate_batch(
            count=args.count,
            fake=fake,
            rng=rng,
            profiles=profiles,
            user_state=user_state,
        )

        print(
            f"Producing exactly "
            f"{args.count} transactions..."
        )

        for transaction in transactions:

            producer.send(
                TOPIC_NAME,
                value=transaction,
            )

            emitted += 1

            risk_level = transaction["risk_level"]

            risk_counts[risk_level] += 1

            print(
                f"[{emitted}/{args.count}] "
                f"{transaction['scenario']} "
                f"| {risk_level}"
            )

            time.sleep(args.delay)

        producer.flush()

        print()
        print(
            f"COMPLETE: {emitted} transactions produced"
        )
        print(
            f"LOW: {risk_counts['LOW']}"
        )
        print(
            f"MEDIUM: {risk_counts['MEDIUM']}"
        )
        print(
            f"HIGH: {risk_counts['HIGH']}"
        )
        print(
            f"CRITICAL: {risk_counts['CRITICAL']}"
        )

    except KeyboardInterrupt:

        producer.flush()

        print(
            f"\nStopped after "
            f"{emitted} transactions."
        )

    finally:

        producer.close()


if __name__ == "__main__":
    main()