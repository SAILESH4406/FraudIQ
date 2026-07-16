from datetime import datetime

from .constants import *


def _parse_timestamp(value):
    if not value:
        return None
    if isinstance(value, datetime):
        return value
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        return None


# ==========================================================
# Amount Component
# ==========================================================

def amount_component(amount, avg_amount):
    """Continuous scoring based on how much larger the transaction is compared to the user's average."""

    ratio = amount / (avg_amount + 1)

    score = min(ratio * 10, MAX_AMOUNT_COMPONENT)

    explanation = None

    if ratio >= LOW_RATIO:
        explanation = {
            "category": CATEGORY_AMOUNT,
            "reason": f"Transaction amount is {ratio:.1f}× user's average",
            "points": round(score),
        }

    return score, explanation


# ==========================================================
# Merchant Component
# ==========================================================

def merchant_component(known_merchant):
    if known_merchant:
        return 0, None

    return UNKNOWN_MERCHANT_POINTS, {
        "category": CATEGORY_MERCHANT,
        "reason": "Unknown Merchant",
        "points": UNKNOWN_MERCHANT_POINTS,
    }


# ==========================================================
# High Value Transaction Component
# ==========================================================

def value_component(amount):
    if amount >= VERY_HIGH_VALUE_AMOUNT:
        return VERY_HIGH_VALUE_POINTS, {
            "category": CATEGORY_AMOUNT,
            "reason": "Very High Value Transaction",
            "points": VERY_HIGH_VALUE_POINTS,
        }

    if amount >= HIGH_VALUE_AMOUNT:
        return HIGH_VALUE_POINTS, {
            "category": CATEGORY_AMOUNT,
            "reason": "High Value Transaction",
            "points": HIGH_VALUE_POINTS,
        }

    return 0, None


# ==========================================================
# Time Component
# ==========================================================

def time_component():
    hour = datetime.now().hour

    if hour >= 23 or hour <= 5:
        return NIGHT_TRANSACTION_POINTS, {
            "category": CATEGORY_TIME,
            "reason": "Night Time Transaction",
            "points": NIGHT_TRANSACTION_POINTS,
        }

    return 0, None


# ==========================================================
# Behavior Component
# ==========================================================

def behavior_component(txn):
    """Placeholder for legacy behavior checks."""
    return 0, None


# ==========================================================
# Business Rule Engine
# ==========================================================

def evaluate_business_rules(txn):
    """Combine configurable fraud rule points into a single business-rule score."""
    score = 0
    explanations = []
    breakdown = {}

    amount = float(txn.get("amount", 0) or 0)
    avg_amount = float(txn.get("user_avg_amount", 0) or 0)
    ratio = amount / (avg_amount + 1)

    if amount >= AMOUNT_THRESHOLD:
        score += AMOUNT_THRESHOLD_POINTS
        explanations.append({
            "category": CATEGORY_AMOUNT,
            "reason": f"Amount {amount:,.0f} exceeds threshold of {AMOUNT_THRESHOLD:,.0f}",
            "points": AMOUNT_THRESHOLD_POINTS,
        })
        breakdown["amount_threshold"] = AMOUNT_THRESHOLD_POINTS

    if ratio >= AMOUNT_RATIO_THRESHOLD:
        score += AMOUNT_RATIO_POINTS
        explanations.append({
            "category": CATEGORY_AMOUNT,
            "reason": f"Amount is {ratio:.1f}× the user's average spend",
            "points": AMOUNT_RATIO_POINTS,
        })
        breakdown["amount_ratio"] = AMOUNT_RATIO_POINTS

    if not txn.get("known_merchant", True):
        score += UNKNOWN_MERCHANT_POINTS
        explanations.append({
            "category": CATEGORY_MERCHANT,
            "reason": "Unknown Merchant",
            "points": UNKNOWN_MERCHANT_POINTS,
        })
        breakdown["unknown_merchant"] = UNKNOWN_MERCHANT_POINTS

    known_location = txn.get("known_location")
    if known_location is False:
        score += UNKNOWN_LOCATION_POINTS
        explanations.append({
            "category": CATEGORY_BEHAVIOR,
            "reason": "Unknown location",
            "points": UNKNOWN_LOCATION_POINTS,
        })
        breakdown["unknown_location"] = UNKNOWN_LOCATION_POINTS

    timestamp = _parse_timestamp(txn.get("timestamp"))
    hour = timestamp.hour if timestamp else datetime.now().hour
    if hour >= 0 and hour <= 4:
        score += MIDNIGHT_TRANSACTION_POINTS
        explanations.append({
            "category": CATEGORY_TIME,
            "reason": "Midnight transaction",
            "points": MIDNIGHT_TRANSACTION_POINTS,
        })
        breakdown["midnight"] = MIDNIGHT_TRANSACTION_POINTS

    if txn.get("new_device") or txn.get("device") == "Web" and txn.get("device") != txn.get("preferred_device"):
        score += NEW_DEVICE_POINTS
        explanations.append({
            "category": CATEGORY_BEHAVIOR,
            "reason": "New device",
            "points": NEW_DEVICE_POINTS,
        })
        breakdown["new_device"] = NEW_DEVICE_POINTS

    velocity_count = txn.get("velocity_count") or txn.get("velocity")
    if velocity_count and int(velocity_count) >= 3:
        score += VELOCITY_ATTACK_POINTS
        explanations.append({
            "category": CATEGORY_BEHAVIOR,
            "reason": "Velocity attack",
            "points": VELOCITY_ATTACK_POINTS,
        })
        breakdown["velocity"] = VELOCITY_ATTACK_POINTS

    failed_attempt_count = txn.get("failed_attempt_count") or txn.get("multiple_failed_attempts")
    if failed_attempt_count and int(failed_attempt_count) >= 3:
        score += MULTIPLE_FAILED_ATTEMPTS_POINTS
        explanations.append({
            "category": CATEGORY_BEHAVIOR,
            "reason": "Multiple failed attempts",
            "points": MULTIPLE_FAILED_ATTEMPTS_POINTS,
        })
        breakdown["failed_attempts"] = MULTIPLE_FAILED_ATTEMPTS_POINTS

    if txn.get("is_foreign") or txn.get("foreign_transaction"):
        score += FOREIGN_TRANSACTION_POINTS
        explanations.append({
            "category": CATEGORY_BEHAVIOR,
            "reason": "Foreign transaction",
            "points": FOREIGN_TRANSACTION_POINTS,
        })
        breakdown["foreign_transaction"] = FOREIGN_TRANSACTION_POINTS

    if txn.get("new_ip") or txn.get("new_ip_address"):
        score += NEW_IP_POINTS
        explanations.append({
            "category": CATEGORY_BEHAVIOR,
            "reason": "New IP",
            "points": NEW_IP_POINTS,
        })
        breakdown["new_ip"] = NEW_IP_POINTS

    if txn.get("impossible_travel"):
        score += IMPOSSIBLE_TRAVEL_POINTS
        explanations.append({
            "category": CATEGORY_BEHAVIOR,
            "reason": "Impossible travel",
            "points": IMPOSSIBLE_TRAVEL_POINTS,
        })
        breakdown["impossible_travel"] = IMPOSSIBLE_TRAVEL_POINTS

    breakdown["total"] = score
    return score, explanations, breakdown
