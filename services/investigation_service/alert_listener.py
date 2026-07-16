import json
import threading
import asyncio

from kafka import KafkaConsumer

from services.investigation_service.websocket_manager import (
    manager
)

consumer = KafkaConsumer(
    "risk_alerts",
    bootstrap_servers="localhost:9092",
    auto_offset_reset="latest",
    value_deserializer=lambda m:
        json.loads(
            m.decode("utf-8")
        )
)

event_loop = None


def start_listener(loop):

    global event_loop

    event_loop = loop

    print("Alert Listener Started...")

    for message in consumer:

        alert = message.value

        # The dashboard is an escalation feed, not a duplicate stream of every case.
        if alert["severity"] == "LOW" or (
            alert["severity"] == "MEDIUM" and alert["fraud_score"] <= 70
        ):
            continue

        # ============================================
        # Beautiful Terminal Alert
        # ============================================

        print()

        print("=" * 70)

        print(f"🚨 LIVE {alert['severity']} ALERT")

        print("-" * 70)

        print(f"User       : {alert['user_id']}")
        print(f"Merchant   : {alert['merchant']}")
        print(f"Amount     : ₹{alert['amount']:,.2f}")

        print()

        print(f"Score      : {alert['fraud_score']}")
        print(f"Severity   : {alert['severity']}")
        print(f"Priority   : {alert['priority']}")

        print()

        print("Reasons")

        for reason in alert["explanations"]:

            print(

                f" ✓ "

                f"[{reason['category']}] "

                f"{reason['reason']} "

                f"(+{reason['points']})"

            )

        print("=" * 70)

        # ============================================
        # Broadcast to Dashboard
        # ============================================

        future = asyncio.run_coroutine_threadsafe(

            manager.broadcast(

                {

                    "transaction_id":
                        alert["transaction_id"],

                    "user_id":
                        alert["user_id"],

                    "merchant":
                        alert["merchant"],

                    "amount":
                        alert["amount"],

                    "risk_score":
                        alert["fraud_score"],

                    "severity":
                        alert["severity"],

                    "priority":
                        alert["priority"],

                    "risk_breakdown":
                        alert["risk_breakdown"],

                    "explanations":
                        alert["explanations"]

                }

            ),

            event_loop

        )

        future.result()
