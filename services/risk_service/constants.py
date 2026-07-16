"""
Enterprise Fraud Intelligence Platform
Risk Engine Constants
"""

# ==========================================================
# GENERAL
# ==========================================================

MAX_RISK_SCORE = 100


# ==========================================================
# ML COMPONENT WEIGHTS
# ==========================================================

# Contribution of ML probability (0-1)
XGB_WEIGHT = 65

# Contribution of Isolation Forest anomaly score (0-1)
ISO_WEIGHT = 25


# ==========================================================
# BUSINESS RULE LIMITS
# ==========================================================

# Maximum contribution allowed from amount ratio
MAX_AMOUNT_COMPONENT = 30

# Business rule points
AMOUNT_THRESHOLD = 50_000
AMOUNT_THRESHOLD_POINTS = 20
AMOUNT_RATIO_THRESHOLD = 4.0
AMOUNT_RATIO_POINTS = 18
UNKNOWN_MERCHANT_POINTS = 15
UNKNOWN_LOCATION_POINTS = 12
MIDNIGHT_TRANSACTION_POINTS = 10
NEW_DEVICE_POINTS = 10
VELOCITY_ATTACK_POINTS = 16
MULTIPLE_FAILED_ATTEMPTS_POINTS = 14
FOREIGN_TRANSACTION_POINTS = 14
NEW_IP_POINTS = 10
IMPOSSIBLE_TRAVEL_POINTS = 20


# ==========================================================
# AMOUNT RULES
# ==========================================================

HIGH_VALUE_AMOUNT = 35_000
VERY_HIGH_VALUE_AMOUNT = 65_000

HIGH_VALUE_POINTS = 24
VERY_HIGH_VALUE_POINTS = 35


# ==========================================================
# USER AMOUNT RATIO
# ==========================================================

# These are only used to determine whether
# we should generate an explanation.
#
# Actual score is continuous.
LOW_RATIO = 1.5
MEDIUM_RATIO = 2.0
HIGH_RATIO = 3.0


# ==========================================================
# RISK SEVERITY
# ==========================================================

CRITICAL_THRESHOLD = 75
HIGH_THRESHOLD = 58
MEDIUM_THRESHOLD = 32

# ==========================================================
# INVESTIGATION DECISION THRESHOLDS
# (controls whether a case is even created)
# ==========================================================

AUTO_APPROVE_THRESHOLD = 40     # score < 40  -> no case, auto-approved
REVIEW_THRESHOLD = 70           # 40-69       -> review queue
INVESTIGATION_THRESHOLD = 90    # 70-89 investigate, 90+ critical

ACTION_AUTO_APPROVE = "AUTO_APPROVE"
ACTION_REVIEW_QUEUE = "REVIEW_QUEUE"
ACTION_INVESTIGATE = "INVESTIGATE"
ACTION_CRITICAL = "CRITICAL_CASE"

# ==========================================================
# PRIORITIES
# ==========================================================

PRIORITY_CRITICAL = "P1"
PRIORITY_HIGH = "P2"
PRIORITY_MEDIUM = "P3"
PRIORITY_LOW = "P4"


# ==========================================================
# CATEGORY NAMES
# ==========================================================

CATEGORY_ML = "Machine Learning"
CATEGORY_ISOLATION = "Isolation Forest"
CATEGORY_AMOUNT = "Transaction Amount"
CATEGORY_MERCHANT = "Merchant"
CATEGORY_TIME = "Temporal"
CATEGORY_BEHAVIOR = "Behavior"
