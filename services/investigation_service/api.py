"""HTTP and WebSocket API for investigation workflows."""

import asyncio
import json
import os
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import bcrypt
import jwt
from pymongo.errors import PyMongoError

try:
    from kafka import KafkaProducer
except Exception:  # pragma: no cover - optional runtime dependency
    KafkaProducer = None
from fastapi import Body, Depends, FastAPI, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from database.mongodb.mongo_client import (
    cases_collection,
    db,
    profiles_collection,
    training_labels_collection,
    users_collection,
)
from services.investigation_service.alert_listener import start_listener
from services.investigation_service.websocket_manager import manager


SECRET_KEY = os.environ.get("JWT_SECRET", "fraud-intelligence-secret")
ALGORITHM = "HS256"
security = HTTPBearer(auto_error=False)

app = FastAPI(title="Fraud Investigation API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed_password.encode("utf-8"))


def create_token(username: str, role: str) -> str:
    payload = {"sub": username, "role": role, "exp": datetime.now(timezone.utc) + timedelta(days=7)}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(security)):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc
    return payload


def require_role(*allowed_roles: str):
    def dependency(user=Depends(get_current_user)):
        if user.get("role") not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return dependency


def serialize(document: dict[str, Any] | None):
    if document is None:
        return None
    document["_id"] = str(document["_id"])
    return document


def serialize_case(document: dict[str, Any] | None):
    if document is None:
        return None
    document = dict(document)
    document["_id"] = str(document["_id"])
    document["history"] = document.get("audit_log") or []
    if not document["history"]:
        fallback_entries = []
        if document.get("assigned_to"):
            fallback_entries.append({
                "timestamp": document.get("updated_at") or document.get("created_at"),
                "actor": document.get("updated_by") or "System",
                "action": "assigned",
                "details": f"Assigned to {document['assigned_to']}",
            })
        if document.get("notes"):
            fallback_entries.append({
                "timestamp": document.get("updated_at") or document.get("created_at"),
                "actor": document.get("updated_by") or "System",
                "action": "notes_updated",
                "details": "Analyst notes recorded",
            })
        if document.get("resolution"):
            fallback_entries.append({
                "timestamp": document.get("updated_at") or document.get("created_at"),
                "actor": document.get("updated_by") or "System",
                "action": "resolved",
                "details": f"Resolved as {document['resolution']}",
            })
        document["history"] = fallback_entries
    document["audit_log"] = document["history"]
    document["updated_by"] = document.get("updated_by") or document.get("assigned_to") or "System"
    return document

def get_model_version() -> str:
    candidates = [
        Path(__file__).resolve().parents[2] / "retraining" / "model_version_history.json",  # project root/retraining
        Path(__file__).resolve().parents[1] / "retraining" / "model_version_history.json",  # legacy services/retraining
    ]
    history_path = next((p for p in candidates if p.exists()), None)
    if history_path is None:
        return "N/A"
    try:
        history = json.loads(history_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return "N/A"
    if not history:
        return "N/A"
    latest = history[-1]
    return str(latest.get("model_version") or latest.get("artifact") or "N/A")

@app.get("/model-metrics")
def model_metrics(user=Depends(require_role("ADMIN"))):
    """Retraining history with old-vs-new metrics, for the comparison dashboard."""
    candidates = [
        Path(__file__).resolve().parents[2] / "retraining" / "model_version_history.json",
        Path(__file__).resolve().parents[1] / "retraining" / "model_version_history.json",
    ]
    history_path = next((p for p in candidates if p.exists()), None)
    if history_path is None:
        return {"history": [], "latest": None}
    try:
        history = json.loads(history_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {"history": [], "latest": None}
    return {"history": history, "latest": history[-1] if history else None}

def check_kafka_status() -> dict[str, Any]:
    if KafkaProducer is None:
        return {"status": "DOWN", "healthy": False, "detail": "Kafka client unavailable"}
    try:
        producer = KafkaProducer(bootstrap_servers=["localhost:9092"], api_version=(2, 8, 1), request_timeout_ms=2000)
        healthy = bool(producer.bootstrap_connected())
        producer.close()
        return {"status": "UP" if healthy else "DOWN", "healthy": healthy, "detail": "Kafka broker reachable" if healthy else "Kafka broker unreachable"}
    except Exception as exc:  # pragma: no cover - runtime dependency
        return {"status": "DOWN", "healthy": False, "detail": str(exc)}


def check_mongodb_status() -> dict[str, Any]:
    try:
        db.command("ping")
        return {"status": "UP", "healthy": True, "detail": "MongoDB ping successful"}
    except PyMongoError as exc:
        return {"status": "DOWN", "healthy": False, "detail": str(exc)}


_monitoring_cache: dict[str, Any] | None = None
_monitoring_cache_ts: datetime | None = None
_monitoring_ttl_seconds = 10


_analytics_cache: dict[str, Any] | None = None
_analytics_cache_ts: datetime | None = None
_analytics_ttl_seconds = 15


def _build_monitoring_summary() -> dict[str, Any]:
    mongo_status = check_mongodb_status()
    kafka_status = check_kafka_status()
    window = datetime.now(timezone.utc) - timedelta(minutes=1)
    recent_transactions = cases_collection.count_documents({"created_at": {"$gte": window}})
    recent_alerts = cases_collection.count_documents({"created_at": {"$gte": window}, "severity": {"$in": ["HIGH", "CRITICAL"]}})

    services = [
        ("Fraud Engine", kafka_status["healthy"] and mongo_status["healthy"]),
        ("User Profile Service", kafka_status["healthy"] and mongo_status["healthy"]),
        ("Risk Engine", kafka_status["healthy"] and mongo_status["healthy"]),
        ("Investigation Service", mongo_status["healthy"]),
    ]
    service_statuses = []
    for name, healthy in services:
        service_statuses.append({"name": name, "status": "UP" if healthy else "DOWN", "healthy": healthy})

    overall_healthy = mongo_status["healthy"] and kafka_status["healthy"] and all(item["healthy"] for item in service_statuses)
    overall_status = "HEALTHY" if overall_healthy else "DEGRADED" if mongo_status["healthy"] or kafka_status["healthy"] else "DOWN"
    return {
        "kafka": kafka_status,
        "mongodb": mongo_status,
        "services": service_statuses,
        "model_version": get_model_version(),
        "transactions_per_minute": round(recent_transactions, 1),
        "alerts_per_minute": round(recent_alerts, 1),
        "system_health": {"status": overall_status, "healthy": overall_healthy},
    }


def build_monitoring_summary() -> dict[str, Any]:
    """Return a cached monitoring snapshot to avoid slow checks per-request."""
    global _monitoring_cache, _monitoring_cache_ts
    now = datetime.now(timezone.utc)
    if _monitoring_cache and _monitoring_cache_ts and (now - _monitoring_cache_ts).total_seconds() < _monitoring_ttl_seconds:
        return _monitoring_cache
    snapshot = _build_monitoring_summary()
    _monitoring_cache = snapshot
    _monitoring_cache_ts = now
    return snapshot


def append_audit_entry(case_id: str, actor: str, action: str, details: str, timestamp: datetime | None = None):
    entry = {
        "timestamp": timestamp or utcnow(),
        "actor": actor,
        "action": action,
        "details": details,
    }
    cases_collection.update_one(
        {"case_id": case_id},
        {"$push": {"audit_log": entry}, "$set": {"updated_at": entry["timestamp"], "updated_by": actor}},
    )
    return entry


@app.on_event("startup")
async def startup_event():
    training_labels_collection.create_index("case_id", unique=True)
    cases_collection.create_index([("created_at", -1)])
    cases_collection.create_index([("severity", 1), ("created_at", -1)])
    cases_collection.create_index("user_id")
    cases_collection.create_index("resolution")
    cases_collection.create_index("merchant")
    profiles_collection.create_index([("transaction_count", -1), ("user_id", 1)])
    users_collection.create_index("username", unique=True)
    loop = asyncio.get_running_loop()
    threading.Thread(target=start_listener, args=(loop,), daemon=True).start()

@app.get("/")
def home():
    return {"message": "Fraud Investigation API Running"}


@app.post("/auth/signup")
def signup(payload: dict[str, Any]):
    username = str(payload.get("username", "")).strip()
    password = str(payload.get("password", ""))
    role = str(payload.get("role", "analyst")).strip().upper()
    if not username or len(password) < 6:
        raise HTTPException(status_code=422, detail="Username and password are required")
    if role not in {"ADMIN", "ANALYST"}:
        raise HTTPException(status_code=422, detail="Invalid role")
    if users_collection.find_one({"username": {"$regex": f"^{username}$", "$options": "i"}}):
        raise HTTPException(status_code=409, detail="Username already exists")
    user_doc = {"username": username, "password": hash_password(password), "role": role}
    users_collection.insert_one(user_doc)
    return {"message": "User created", "user": {"username": username, "role": role}}


@app.post("/auth/login")
def login(payload: dict[str, Any]):
    username = str(payload.get("username", "")).strip()
    password = str(payload.get("password", ""))
    user = users_collection.find_one({"username": {"$regex": f"^{username}$", "$options": "i"}})
    if not user or not verify_password(password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token(user["username"], user["role"])
    return {"token": token, "user": {"username": user["username"], "role": user["role"]}}


@app.get("/auth/me")
def me(user=Depends(get_current_user)):
    return {"user": {"username": user["sub"], "role": user["role"]}}


@app.get("/admin/health")
def admin_health(user=Depends(require_role("ADMIN"))):
    return {"message": "Admin access granted", "user": user["sub"]}


@app.get("/cases")
def get_cases(
    limit: int = Query(50, ge=1, le=50),
    skip: int = Query(0, ge=0),
    user=Depends(get_current_user)
):
    """Bounded investigation workspace feed; clients must page rather than scan."""
    projection = {"case_id": 1, "user_id": 1, "merchant": 1, "amount": 1,
                  "risk_score": 1, "severity": 1, "priority": 1, "status": 1,
                  "resolution": 1, "created_at": 1, "updated_at": 1, "updated_by": 1,
                  "locked": 1,"resolved_by": 1,"resolved_at": 1,
                  "assigned_to": 1, "notes": 1, "audit_log": 1}
    return [serialize_case(case) for case in cases_collection.find({}, projection).sort("created_at", -1).skip(skip).limit(limit)]


@app.get("/cases/{case_id}")
def get_case(case_id: str, user=Depends(get_current_user)):
    case = serialize_case(cases_collection.find_one({"case_id": case_id}))
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case


@app.put("/cases/{case_id}/status")
def update_status(case_id: str, status: str = Body(...), user=Depends(require_role("ADMIN", "ANALYST"))):
    status = status.upper().strip()
    if status not in {"OPEN", "CLOSED"}:
        case = cases_collection.find_one({"case_id": case_id})

        if not case:
            raise HTTPException(
                status_code=404,
                detail="Case not found"
            )

        if case.get("locked"):

            if (
                case.get("resolved_by") == user["sub"]
                or user["role"] != "ADMIN"
            ):

                raise HTTPException(
                    status_code=403,
                    detail="Locked case."
                )
    result = cases_collection.update_one(
        {"case_id": case_id}, {"$set": {"status": status, "updated_at": utcnow(), "updated_by": user.get("sub", "System")}}
    )
    if not result.matched_count:
        raise HTTPException(status_code=404, detail="Case not found")
    append_audit_entry(case_id, user.get("sub", "System"), "status_updated", f"Status changed to {status}")
    return {"message": "Status updated"}


@app.put("/cases/{case_id}/assign")
def assign_case(case_id: str, analyst: str = Body(...), user=Depends(require_role("ADMIN", "ANALYST"))):
    analyst = analyst.strip()
    if not analyst:
        case = cases_collection.find_one({"case_id": case_id})

        if not case:
            raise HTTPException(
                status_code=404,
                detail="Case not found"
            )

        if case.get("locked"):

            if (
                case.get("resolved_by") == user["sub"]
                or user["role"] != "ADMIN"
            ):

                raise HTTPException(
                    status_code=403,
                    detail="Locked case."
                )
        
    result = cases_collection.update_one(
        {"case_id": case_id}, {"$set": {"assigned_to": analyst, "updated_at": utcnow(), "updated_by": user.get("sub", "System")}}
    )
    if not result.matched_count:
        raise HTTPException(status_code=404, detail="Case not found")
    append_audit_entry(case_id, user.get("sub", "System"), "assigned", f"Assigned to {analyst}")
    return {"message": "Case assigned"}


@app.put("/cases/{case_id}/notes")
def update_notes(case_id: str, notes: str = Body(...), user=Depends(require_role("ADMIN", "ANALYST"))):
    case = cases_collection.find_one({"case_id": case_id})

    if not case:
        raise HTTPException(
            status_code=404,
            detail="Case not found"
        )

    if case.get("locked"):

        if (
            case.get("resolved_by") == user["sub"]
            or user["role"] != "ADMIN"
        ):

            raise HTTPException(
                status_code=403,
                detail="Locked case."
            )
    result = cases_collection.update_one(
        {"case_id": case_id}, {"$set": {"notes": notes, "updated_at": utcnow(), "updated_by": user.get("sub", "System")}}
    )
    if not result.matched_count:
        raise HTTPException(status_code=404, detail="Case not found")
    append_audit_entry(case_id, user.get("sub", "System"), "notes_updated", "Analyst notes updated")
    return {"message": "Notes saved"}


@app.put("/cases/{case_id}/resolution")
def update_resolution(
    case_id: str,
    resolution: str = Body(...),
    user=Depends(
        require_role(
            "ADMIN",
            "ANALYST"
        )
    ),
):

    """
    Resolve a case and save the analyst label
    for future model retraining.
    """

    # ------------------------------------------------------
    # 1. Normalize resolution
    # ------------------------------------------------------

    resolution = (
        resolution
        .upper()
        .strip()
        .replace(" ", "_")
    )

    allowed_resolutions = {
        "FRAUD",
        "LEGIT",
        "FALSE_POSITIVE",
        "PENDING_REVIEW",
    }

    if resolution not in allowed_resolutions:

        raise HTTPException(
            status_code=422,

            detail=(
                "Resolution must be "
                "FRAUD, LEGIT, "
                "FALSE_POSITIVE, "
                "or PENDING_REVIEW"
            ),
        )

    # ------------------------------------------------------
    # 2. Find the case
    # ------------------------------------------------------

    case = cases_collection.find_one(
        {
            "case_id": case_id
        }
    )

    if not case:

        raise HTTPException(

            status_code=404,

            detail="Case not found",
        )

    # ------------------------------------------------------
    # 3. Prevent resolving the same case twice
    # ------------------------------------------------------

    if case.get("locked"):

        raise HTTPException(

            status_code=403,

            detail=(
                "Case has already been resolved."
            ),
        )

    # ------------------------------------------------------
    # 4. Timestamp
    # ------------------------------------------------------

    timestamp = utcnow()

    analyst = user.get(
        "sub",
        "System",
    )

    # ------------------------------------------------------
    # 5. Close the case
    # ------------------------------------------------------

    cases_collection.update_one(

        {
            "case_id": case_id
        },

        {
            "$set": {

                "resolution": resolution,

                "status": "CLOSED",

                "locked": True,

                "resolved_by": analyst,

                "resolved_at": timestamp,

                "updated_at": timestamp,

                "updated_by": analyst,
            }
        },
    )

    # ------------------------------------------------------
    # 6. Audit log
    # ------------------------------------------------------

    append_audit_entry(

        case_id,

        analyst,

        "resolved",

        f"Resolved as {resolution}",

        timestamp,
    )

    # ------------------------------------------------------
    # 7. Capture training label
    # ------------------------------------------------------

    ml = case.get(
        "ml",
        {},
    )

    features = case.get(
        "user_features",
        {},
    )

    label = {

        "case_id": case_id,

        "transaction_id": case.get(
            "transaction_id"
        ),

        "user_id": case.get(
            "user_id"
        ),

        "amount": case.get(
            "amount",
            0,
        ),

        "merchant": case.get(
            "merchant"
        ),

        "xgb_probability": ml.get(
            "xgb_probability",
            0,
        ),

        "isolation_score": ml.get(
            "isolation_score",
            0,
        ),

        "risk_score": case.get(
            "risk_score",
            0,
        ),

        "known_merchant": bool(
            features.get(
                "known_merchant",
                False,
            )
        ),

        "transaction_count": features.get(
            "transaction_count",
            0,
        ),

        "avg_amount": features.get(
            "avg_amount",
            0,
        ),

        "prediction": case.get(
            "severity",
            "UNKNOWN",
        ),

        "ground_truth": resolution,

        "analyst": case.get(
            "assigned_to"
        )
        or "Unassigned",

        "timestamp": timestamp,
    }

    training_labels_collection.update_one(

        {
            "case_id": case_id
        },

        {
            "$set": label
        },

        upsert=True,
    )

    return {

        "message": (
            "Resolution saved and "
            "training label captured"
        ),

        "case_id": case_id,

        "resolution": resolution,
    }

@app.get("/cases/{case_id}/explanations")
def get_explanations(case_id: str, user=Depends(get_current_user)):
    case = cases_collection.find_one({"case_id": case_id}, {"explanations": 1})
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case.get("explanations", [])


@app.get("/metrics")
def metrics(user=Depends(get_current_user)):
    result = list(cases_collection.aggregate([{"$group": {
        "_id": None,
        "total_cases": {"$sum": 1},
        "closed_cases": {"$sum": {"$cond": [{"$eq": ["$status", "CLOSED"]}, 1, 0]}},
        "fraud_cases": {"$sum": {"$cond": [{"$eq": ["$resolution", "FRAUD"]}, 1, 0]}},
        "legit_cases": {"$sum": {"$cond": [{"$eq": ["$resolution", "LEGIT"]}, 1, 0]}},
        "average_risk": {"$avg": {"$ifNull": ["$risk_score", 0]}},
    }}]))
    values = result[0] if result else {}
    total, closed = values.get("total_cases", 0), values.get("closed_cases", 0)
    return {**values, "_id": None, "open_cases": total - closed, "average_risk": round(values.get("average_risk", 0), 1)}


@app.get("/top-users")
def top_users(user=Depends(get_current_user)):
    pipeline = [{"$group": {"_id": "$user_id", "transactions": {"$sum": 1}, "average_risk": {"$avg": "$risk_score"}, "fraud_cases": {"$sum": {"$cond": [{"$eq": ["$resolution", "FRAUD"]}, 1, 0]}}}}, {"$sort": {"average_risk": -1}}, {"$limit": 5}]
    return list(cases_collection.aggregate(pipeline))

@app.get("/profiles")
def get_profiles(
    limit: int = Query(20, ge=1, le=100),
    skip: int = Query(0, ge=0),

    user_id: int | None = Query(
        None,
        description="Exact user ID"
    ),

    merchant: str | None = Query(
        None,
        description="Partial trusted merchant search"
    ),

    min_risk: float | None = Query(
        None,
        ge=0,
        le=100
    ),

    max_risk: float | None = Query(
        None,
        ge=0,
        le=100
    ),

    min_transactions: int | None = Query(
        None,
        ge=0
    ),

    fraud_only: bool = Query(False),

    sort_by: str = Query(
        "transaction_count"
    ),

    user=Depends(get_current_user),
):
    """
    Return paginated behavioural user profiles
    with fraud-intelligence filters.
    """

    match_stage = {}

    # --------------------------------------------------
    # USER ID FILTER
    # --------------------------------------------------

    if user_id is not None:
        match_stage["user_id"] = user_id

    # --------------------------------------------------
    # MERCHANT FILTER
    # --------------------------------------------------

    if merchant:
        match_stage["trusted_merchants"] = {
            "$regex": merchant,
            "$options": "i",
        }

    # --------------------------------------------------
    # TRANSACTION FILTER
    # --------------------------------------------------

    if min_transactions is not None:
        match_stage["transaction_count"] = {
            "$gte": min_transactions
        }

    pipeline = []

    if match_stage:
        pipeline.append({
            "$match": match_stage
        })

    # --------------------------------------------------
    # JOIN INVESTIGATIONS
    # --------------------------------------------------

    pipeline.append({
        "$lookup": {
            "from": "investigations",
            "localField": "user_id",
            "foreignField": "user_id",
            "as": "cases",
        }
    })

    # --------------------------------------------------
    # CALCULATED USER INTELLIGENCE
    # --------------------------------------------------

    pipeline.append({
        "$addFields": {

            "fraud_cases": {
                "$size": {
                    "$filter": {
                        "input": "$cases",
                        "as": "case",
                        "cond": {
                            "$eq": [
                                "$$case.resolution",
                                "FRAUD",
                            ]
                        },
                    }
                }
            },

            "legit_cases": {
                "$size": {
                    "$filter": {
                        "input": "$cases",
                        "as": "case",
                        "cond": {
                            "$eq": [
                                "$$case.resolution",
                                "LEGIT",
                            ]
                        },
                    }
                }
            },

            "average_risk": {
                "$ifNull": [
                    {
                        "$avg": "$cases.risk_score"
                    },
                    0,
                ]
            },

            "last_seen": {
                "$max": "$cases.created_at"
            },

            "total_cases": {
                "$size": "$cases"
            },
        }
    })

    # --------------------------------------------------
    # RISK FILTERS
    # --------------------------------------------------

    risk_conditions = {}

    if min_risk is not None:
        risk_conditions["$gte"] = min_risk

    if max_risk is not None:
        risk_conditions["$lte"] = max_risk

    if risk_conditions:
        pipeline.append({
            "$match": {
                "average_risk": risk_conditions
            }
        })

    # --------------------------------------------------
    # FRAUD ONLY FILTER
    # --------------------------------------------------

    if fraud_only:
        pipeline.append({
            "$match": {
                "fraud_cases": {
                    "$gt": 0
                }
            }
        })

    # --------------------------------------------------
    # SORTING
    # --------------------------------------------------

    allowed_sort_fields = {
        "transaction_count": "transaction_count",
        "average_risk": "average_risk",
        "last_seen": "last_seen",
        "user_id": "user_id",
    }

    sort_field = allowed_sort_fields.get(
        sort_by,
        "transaction_count"
    )

    sort_direction = (
        1
        if sort_field == "user_id"
        else -1
    )

    pipeline.append({
        "$sort": {
            sort_field: sort_direction,
            "user_id": 1,
        }
    })

    # --------------------------------------------------
    # TOTAL COUNT
    # --------------------------------------------------

    count_pipeline = pipeline + [
        {
            "$count": "total"
        }
    ]

    count_result = list(
        profiles_collection.aggregate(
            count_pipeline
        )
    )

    total = (
        count_result[0]["total"]
        if count_result
        else 0
    )

    # --------------------------------------------------
    # PAGINATED RESULTS
    # --------------------------------------------------

    data_pipeline = pipeline + [
        {
            "$skip": skip
        },
        {
            "$limit": limit
        },
        {
            "$project": {
                "cases": 0
            }
        },
    ]

    items = [
        serialize(profile)
        for profile in profiles_collection.aggregate(
            data_pipeline
        )
    ]

    return {
        "items": items,
        "total": total,
        "limit": limit,
        "skip": skip,
    }

    
def get_profile(user_id: int, user=Depends(get_current_user)):
    profile = serialize(profiles_collection.find_one({"user_id": user_id}))
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)


@app.get("/dashboard")
def dashboard_summary(user=Depends(get_current_user)):
    """One bounded aggregation for the executive dashboard, never collection scans to UI."""
    total_cases = cases_collection.count_documents({})
    closed_cases = cases_collection.count_documents({"status": "CLOSED"})
    fraud_cases = cases_collection.count_documents({"resolution": "FRAUD"})

    pipeline = [
        {"$sort": {"created_at": -1}},
        {"$limit": 20000},
        {"$facet": {
            "metrics": [{"$group": {"_id": None, "average_risk": {"$avg": {"$ifNull": ["$risk_score", 0]}}}}],
            "recent_cases": [{"$limit": 5}, {"$project": {
                "_id": 0, "case_id": 1, "user_id": 1, "merchant": 1, "risk_score": 1,
                "severity": 1, "priority": 1, "status": 1}}],
            "top_users": [{"$group": {"_id": "$user_id", "transactions": {"$sum": 1},
                "average_risk": {"$avg": "$risk_score"}, "fraud_cases": {"$sum": {"$cond": [
                    {"$eq": ["$resolution", "FRAUD"]}, 1, 0]}}}}, {"$sort": {"average_risk": -1}}, {"$limit": 5}],
            "severity": [{"$group": {"_id": "$severity", "count": {"$sum": 1}}}],
            "resolution": [{"$group": {"_id": "$resolution", "count": {"$sum": 1}}}],
        }}
    ]

    result = list(cases_collection.aggregate(pipeline))[0]
    metric = result["metrics"][0] if result["metrics"] else {"average_risk": 0}

    return {"metrics": {"total_cases": total_cases, "closed_cases": closed_cases,
            "open_cases": total_cases - closed_cases, "fraud_cases": fraud_cases,
            "average_risk": round(metric.get("average_risk", 0), 1)},
            "recent_cases": result["recent_cases"], "top_users": result["top_users"],
            "severity": result["severity"], "resolution": result["resolution"],
            "monitoring": build_monitoring_summary()}


@app.get("/analytics")
def analytics(user=Depends(get_current_user)):
    """Return bounded analytics metrics using MongoDB aggregation pipelines only."""
    # simple short-lived cache to reduce heavy aggregation frequency
    global _analytics_cache, _analytics_cache_ts
    now = datetime.now(timezone.utc)
    if _analytics_cache and _analytics_cache_ts and (now - _analytics_cache_ts).total_seconds() < _analytics_ttl_seconds:
        return _analytics_cache

    total_cases = cases_collection.count_documents({})
    closed_cases = cases_collection.count_documents({"status": "CLOSED"})
    fraud_cases = cases_collection.count_documents({"resolution": "FRAUD"})
    legit_cases = cases_collection.count_documents({"resolution": "LEGIT"})

    pipeline = [
        {"$sort": {"created_at": -1}},
        {"$limit": 50000},
        {"$facet": {
            "summary": [{"$group": {"_id": None,
                "average_risk": {"$avg": {"$ifNull": ["$risk_score", 0]}},
                "average_investigation_time": {"$avg": {"$cond": [
                    {"$and": [{"$eq": ["$status", "CLOSED"]}, {"$gt": [{"$subtract": [{"$ifNull": ["$updated_at", "$created_at"]}, "$created_at"]}, 0]}]},
                    {"$divide": [{"$subtract": [{"$ifNull": ["$updated_at", "$created_at"]}, "$created_at"]}, 3600000]},
                    None,
                ]}}}}],
            "severity_distribution": [{"$group": {"_id": "$severity", "count": {"$sum": 1}}}, {"$sort": {"count": -1}}],
            "priority_distribution": [{"$group": {"_id": "$priority", "count": {"$sum": 1}}}, {"$sort": {"count": -1}}],
            "merchant_distribution": [{"$group": {"_id": "$merchant", "count": {"$sum": 1}}}, {"$sort": {"count": -1}}, {"$limit": 8}],
            "fraud_trend": [{"$match": {"resolution": "FRAUD"}}, {"$group": {"_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}}, "count": {"$sum": 1}}}, {"$sort": {"_id": 1}}, {"$limit": 14}],
            "daily_cases": [{"$group": {"_id": {"$dateToString": {"format": "%Y-%m-%d", "date": "$created_at"}}, "count": {"$sum": 1}}}, {"$sort": {"_id": 1}}, {"$limit": 30}],
            "weekly_cases": [{"$group": {"_id": {"$dateToString": {"format": "%Y-W%V", "date": "$created_at"}}, "count": {"$sum": 1}}}, {"$sort": {"_id": 1}}, {"$limit": 12}],
            "monthly_cases": [{"$group": {"_id": {"$dateToString": {"format": "%Y-%m", "date": "$created_at"}}, "count": {"$sum": 1}}}, {"$sort": {"_id": 1}}, {"$limit": 12}],
            "top_risky_users": [{"$group": {"_id": "$user_id", "average_risk": {"$avg": "$risk_score"}, "transactions": {"$sum": 1}, "fraud_cases": {"$sum": {"$cond": [{"$eq": ["$resolution", "FRAUD"]}, 1, 0]}}}}, {"$sort": {"average_risk": -1}}, {"$limit": 8}],
            "top_risky_merchants": [{"$group": {"_id": "$merchant", "average_risk": {"$avg": "$risk_score"}, "cases": {"$sum": 1}, "fraud_cases": {"$sum": {"$cond": [{"$eq": ["$resolution", "FRAUD"]}, 1, 0]}}}}, {"$sort": {"average_risk": -1}}, {"$limit": 8}],
            "resolution_distribution": [{"$group": {"_id": "$resolution", "count": {"$sum": 1}}}, {"$sort": {"count": -1}}],
        }}
    ]


    facet = list(cases_collection.aggregate(pipeline))[0]
    summary_data = facet["summary"][0] if facet["summary"] else {"average_risk": 0, "average_investigation_time": 0}

    open_cases = total_cases - closed_cases
    fraud_rate = round((fraud_cases / total_cases) * 100, 1) if total_cases else 0.0
    legit_rate = round((legit_cases / total_cases) * 100, 1) if total_cases else 0.0

    resp = {
        "total_cases": total_cases,
        "closed_cases": closed_cases,
        "fraud_cases": fraud_cases,
        "legit_cases": legit_cases,
        "open_cases": open_cases,
        "fraud_rate": fraud_rate,
        "legit_rate": legit_rate,
        "average_risk_score": round(summary_data.get("average_risk", 0), 1),
        "average_investigation_time": round(summary_data.get("average_investigation_time", 0), 1),
        "severity_distribution": facet.get("severity_distribution", []),
        "priority_distribution": facet.get("priority_distribution", []),
        "merchant_distribution": facet.get("merchant_distribution", []),
        "fraud_trend": facet.get("fraud_trend", []),
        "daily_cases": facet.get("daily_cases", []),
        "weekly_cases": facet.get("weekly_cases", []),
        "monthly_cases": facet.get("monthly_cases", []),
        "top_risky_users": facet.get("top_risky_users", []),
        "top_risky_merchants": facet.get("top_risky_merchants", []),
        "resolution_distribution": facet.get("resolution_distribution", []),
        "severity": facet.get("severity_distribution", []),
        "timeline": facet.get("daily_cases", []),
        "resolution": facet.get("resolution_distribution", []),
        "top_merchants": facet.get("merchant_distribution", []),
        "top_users": facet.get("top_risky_users", []),
    }

    _analytics_cache = resp
    _analytics_cache_ts = now
    return resp