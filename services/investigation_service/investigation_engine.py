import uuid

from datetime import datetime


def determine_initial_status(action):
    """
    Auto-approved transactions are still stored as case records so
    analysts can override them later, but they start in a distinct
    AUTO_APPROVED status rather than sitting in an active queue.
    Review-queue transactions are lower-severity flags that an
    analyst should glance at, but they aren't a full investigation
    yet. Investigate/Critical actions open as a full OPEN case.
    """
    if action == "AUTO_APPROVE":
        return "AUTO_APPROVED"
    if action == "REVIEW_QUEUE":
        return "REVIEW"
    return "OPEN"


def build_case(txn):
    """Builds a MongoDB-ready investigation case document from an
    enriched, risk-scored transaction."""

    action = txn.get("action", "INVESTIGATE")

    case = {

        # =====================================================
        # Case Information
        # =====================================================

        "case_id": str(uuid.uuid4()),
        "transaction_id": txn["transaction_id"],
        "user_id": txn["user_id"],
        "merchant": txn["merchant"],
        "amount": txn["amount"],

        # =====================================================
        # Risk Intelligence
        # =====================================================

        "risk_score": txn["fraud_score"],
        "severity": txn["severity"],
        "priority": txn["priority"],
        "action": action,
        "risk_breakdown": txn["risk_breakdown"],
        "explanations": txn["explanations"],

        # =====================================================
        # Investigation Workflow
        # =====================================================

        "status": determine_initial_status(action),
        "assigned_to": None,
        "notes": "",
        "resolution": "",

        # =====================================================
        # ML Metadata
        # =====================================================

        "ml": {
            "xgb_probability": txn["xgb_probability"],
            "isolation_score": txn["isolation_score"],
        },

        # =====================================================
        # User Behaviour Features
        # =====================================================

        "user_features": {
            "known_merchant": txn.get("known_merchant", False),
            "transaction_count": txn.get("transaction_count", 0),
            "avg_amount": txn.get("user_avg_amount", 0),
        },

        # =====================================================
        # Audit
        # =====================================================

        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }

    return case


def print_case_summary(case):
    print()
    print("=" * 70)
    print("🕵️  INVESTIGATION CASE CREATED")
    print("-" * 70)
    print(f"Case ID      : {case['case_id']}")
    print(f"Transaction  : {case['transaction_id']}")
    print(f"User         : {case['user_id']}")
    print(f"Merchant     : {case['merchant']}")
    print(f"Amount       : ₹{case['amount']:,.2f}")
    print()
    print(f"Risk Score   : {case['risk_score']}")
    print(f"Severity     : {case['severity']}")
    print(f"Priority     : {case['priority']}")
    print(f"Action       : {case['action']}")
    print()
    print("Risk Breakdown")
    for key, value in case["risk_breakdown"].items():
        print(f"  {key.capitalize():12}: {value}")
    print()
    print("Investigation Reasons")
    for item in case["explanations"]:
        print(
            f" ✓ "
            f"[{item['category']}] "
            f"{item['reason']} "
            f"(+{item['points']})"
        )
    print()
    print(f"Status       : {case['status']}")
    print("=" * 70)