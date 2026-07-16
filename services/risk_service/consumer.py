import json

from kafka import KafkaConsumer
from kafka import KafkaProducer

from .risk_engine import calculate_risk


consumer = KafkaConsumer(
    "fraud_scores",
    bootstrap_servers="localhost:9092",
    auto_offset_reset="latest",
    value_deserializer=lambda m:
        json.loads(
            m.decode("utf-8")
        )
)

producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    value_serializer=lambda v:
        json.dumps(v).encode("utf-8")
)

print("Risk Engine Started...")


for message in consumer:

    txn = message.value

    result = calculate_risk(txn)

    # =====================================================
    # Enrich transaction with risk intelligence
    # =====================================================

    txn["fraud_score"] = result["risk_score"]
    txn["severity"] = result["severity"]
    txn["priority"] = result["priority"]
    txn["action"] = result["action"]
    txn["requires_case"] = result["requires_case"]
    txn["risk_breakdown"] = result["risk_breakdown"]
    txn["explanations"] = result["explanations"]

    # =====================================================
    # Every scored transaction becomes a case record now —
    # even auto-approved ones — so analysts can still override
    # a low-risk transaction to FRAUD / FALSE_POSITIVE later.
    # investigation_service sets the initial status
    # (AUTO_APPROVED / REVIEW / OPEN) based on txn["action"].
    # =====================================================

    producer.send("risk_alerts", txn)

    if not txn["requires_case"]:
        print(f"✅ AUTO-APPROVED (still recorded)  txn={txn['transaction_id']}  score={txn['fraud_score']}")

    # ----------------------------------------------------
    # Profile enrichment happens regardless — every
    # transaction still updates user behavior history
    # ----------------------------------------------------

    producer.send("profile_updates", txn)

    # =====================================================
    # Enterprise Console Output
    # =====================================================

    print("\n" + "=" * 65)
    print(f"🚨 {txn['severity']} RISK ALERT  |  action={txn['action']}")
    print("-" * 65)
    print(f"Transaction : {txn['transaction_id']}")
    print(f"User        : {txn['user_id']}")
    print(f"Merchant    : {txn['merchant']}")
    print(f"Amount      : ₹{txn['amount']:,.2f}")
    print()
    print(f"Risk Score  : {txn['fraud_score']}")
    print(f"Severity    : {txn['severity']}")
    print(f"Priority    : {txn['priority']}")
    print(f"Action      : {txn['action']}")
    print()
    print("Risk Breakdown")
    for key, value in txn["risk_breakdown"].items():
        print(f"  {key.capitalize():12} : {value}")
    print()
    print("Reasons")
    for explanation in txn["explanations"]:
        print(
            f" ✓ "
            f"[{explanation['category']}] "
            f"{explanation['reason']} "
            f"(+{explanation['points']})"
        )
    print("=" * 65)