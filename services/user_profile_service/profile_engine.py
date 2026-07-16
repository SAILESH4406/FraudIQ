from datetime import datetime, timezone


def update_profile(profile, txn):
    """
    Update the behavioural profile for one user transaction.
    """

    # --------------------------------------------------
    # Initialize profile fields
    # --------------------------------------------------

    profile.setdefault("user_id", txn.get("user_id"))

    profile.setdefault("transaction_count", 0)

    profile.setdefault("total_amount", 0.0)

    profile.setdefault("avg_amount", 0.0)

    profile.setdefault("highest_amount", 0.0)

    profile.setdefault(
        "lowest_amount",
        float(txn.get("amount", 0.0)),
    )

    profile.setdefault(
        "trusted_merchants",
        [],
    )

    profile.setdefault(
        "merchant_count",
        0,
    )

    profile.setdefault(
        "last_transaction",
        0.0,
    )

    profile.setdefault(
        "last_merchant",
        "",
    )

    profile.setdefault(
        "last_seen",
        None,
    )

    profile.setdefault(
        "average_risk",
        0.0,
    )

    profile.setdefault(
        "fraud_cases",
        0,
    )

    profile.setdefault(
        "legit_cases",
        0,
    )

    profile.setdefault(
        "high_risk_cases",
        0,
    )

    # --------------------------------------------------
    # Normalize existing merchant list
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

    # Remove empty values and duplicates
    trusted_merchants = list(
        dict.fromkeys(
            merchant
            for merchant in trusted_merchants
            if merchant
        )
    )

    # --------------------------------------------------
    # Transaction values
    # --------------------------------------------------

    amount = float(
        txn.get(
            "amount",
            0,
        )
    )

    merchant = txn.get(
        "merchant"
    )

    # --------------------------------------------------
    # Update running transaction statistics
    # --------------------------------------------------

    old_count = int(
        profile.get(
            "transaction_count",
            0,
        )
    )

    old_total = float(
        profile.get(
            "total_amount",
            0,
        )
    )

    new_count = old_count + 1

    new_total = old_total + amount

    profile["transaction_count"] = new_count

    profile["total_amount"] = round(
        new_total,
        2,
    )

    profile["avg_amount"] = round(
        new_total / new_count,
        2,
    )

    profile["highest_amount"] = max(
        float(
            profile.get(
                "highest_amount",
                0,
            )
        ),
        amount,
    )

    profile["lowest_amount"] = min(
        float(
            profile.get(
                "lowest_amount",
                amount,
            )
        ),
        amount,
    )

    # --------------------------------------------------
    # Trusted Merchant Intelligence
    # --------------------------------------------------

    # A merchant becomes part of the user's behavioural
    # history when the transaction is not explicitly marked
    # as a suspicious unfamiliar merchant.
    #
    # known_merchant is calculated BEFORE this profile is
    # updated, so the first transaction at a merchant may be
    # false even though the merchant should become part of
    # the user's future behavioural history.
    #
    # Therefore, record ordinary merchants here while
    # excluding explicitly suspicious scenarios.

    suspicious_scenarios = {
        "Merchant Abuse",
        "Card Testing",
        "Money Mule",
        "Account Takeover",
        "Stolen Card",
        "Crypto Laundering",
    }

    scenario = txn.get(
        "scenario"
    )

    if (
        merchant
        and
        scenario not in suspicious_scenarios
        and
        merchant not in trusted_merchants
    ):
        trusted_merchants.append(
            merchant
        )

    profile["trusted_merchants"] = trusted_merchants

    profile["merchant_count"] = len(
        trusted_merchants
    )

    # --------------------------------------------------
    # Last activity
    # --------------------------------------------------

    profile["last_transaction"] = amount

    profile["last_merchant"] = merchant

    profile["last_seen"] = datetime.now(
        timezone.utc
    )

    return profile