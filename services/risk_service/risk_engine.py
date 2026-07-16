from .constants import *

from .rules import evaluate_business_rules


def determine_action(score):
    """
    Decides what should happen to this transaction downstream.
    This is SEPARATE from severity — severity describes how risky
    it looks, action decides whether a case gets created at all.
    """
    if score >= INVESTIGATION_THRESHOLD:
        return ACTION_CRITICAL
    if score >= REVIEW_THRESHOLD:
        return ACTION_INVESTIGATE
    if score >= AUTO_APPROVE_THRESHOLD:
        return ACTION_REVIEW_QUEUE
    return ACTION_AUTO_APPROVE


def calculate_risk(txn):

    # =====================================================
    # ML Components
    # =====================================================

    ml_probability = txn["xgb_probability"]
    isolation_score = txn["isolation_score"]

    ml_component = ml_probability * XGB_WEIGHT
    isolation_component = isolation_score * ISO_WEIGHT

    explanations = [
        {
            "category": CATEGORY_ML,
            "reason": f"XGBoost confidence {ml_probability * 100:.1f}%",
            "points": round(ml_component),
        },
        {
            "category": CATEGORY_ISOLATION,
            "reason": f"Isolation Forest anomaly score {isolation_score:.2f}",
            "points": round(isolation_component),
        },
    ]

    # =====================================================
    # Business Rule Engine
    # =====================================================

    business_score, business_explanations, business_breakdown = evaluate_business_rules(txn)

    for explanation in business_explanations:
        explanations.append(explanation)

    # =====================================================
    # Risk Breakdown
    # =====================================================

    risk_breakdown = {
        "ml": round(ml_component),
        "isolation": round(isolation_component),
        "business_rules": round(business_score),
    }
    risk_breakdown.update(business_breakdown)

    # =====================================================
    # Final Risk Score
    # =====================================================

    score = min(MAX_RISK_SCORE, int(ml_component + isolation_component + business_score))

    # =====================================================
    # Severity (how risky it LOOKS)
    # =====================================================

    if score >= CRITICAL_THRESHOLD:
        severity = "CRITICAL"
        priority = PRIORITY_CRITICAL
    elif score >= HIGH_THRESHOLD:
        severity = "HIGH"
        priority = PRIORITY_HIGH
    elif score >= MEDIUM_THRESHOLD:
        severity = "MEDIUM"
        priority = PRIORITY_MEDIUM
    else:
        severity = "LOW"
        priority = PRIORITY_LOW

    # =====================================================
    # Action (what should HAPPEN to it)
    # =====================================================

    action = determine_action(score)
    requires_case = action != ACTION_AUTO_APPROVE

    # =====================================================
    # Final Object
    # =====================================================

    return {
        "risk_score": score,
        "severity": severity,
        "priority": priority,
        "action": action,
        "requires_case": requires_case,
        "risk_breakdown": risk_breakdown,
        "explanations": explanations,
    }