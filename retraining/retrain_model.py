"""Train a replacement XGBoost model from exported analyst labels."""

from datetime import datetime, timezone
from pathlib import Path
import argparse
import json

import joblib
import pandas as pd
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from xgboost import XGBClassifier

FEATURE_COLUMNS = [
    "amount", "xgb_probability", "isolation_score", "risk_score",
    "known_merchant", "transaction_count", "avg_amount",
]

DEPLOYED_MODEL_PATH = Path(__file__).with_name("latest_model.pkl")
METADATA_PATH = Path(__file__).with_name("model_version_history.json")


def _build_version_tag():
    return datetime.now(timezone.utc).strftime("v%Y%m%d-%H%M%S")


def _evaluate(model, X_valid, y_valid):
    predictions = model.predict(X_valid)
    return {
        "accuracy": round(float(accuracy_score(y_valid, predictions)), 4),
        "precision": round(float(precision_score(y_valid, predictions, zero_division=0)), 4),
        "recall": round(float(recall_score(y_valid, predictions, zero_division=0)), 4),
        "f1": round(float(f1_score(y_valid, predictions, zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(y_valid, predictions).tolist(),
        "validation_size": int(len(X_valid)),
    }


def _load_previous_model():
    """Load the currently-deployed model, if any, so we can score it on today's validation split."""
    if not DEPLOYED_MODEL_PATH.exists():
        return None
    try:
        return joblib.load(DEPLOYED_MODEL_PATH).get("model")
    except Exception as exc:  # pragma: no cover - defensive against a corrupt/incompatible artifact
        print(f"Warning: could not load previous model for comparison ({exc})")
        return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, default=Path(__file__).with_name("latest_training.csv"))
    parser.add_argument("--output", type=Path, default=Path(__file__).with_name("new_xgboost.pkl"))
    parser.add_argument("--deploy", action="store_true", help="Automatically deploy the trained model after validation")
    args = parser.parse_args()

    if not args.input.exists():
        raise SystemExit(f"Training data not found: {args.input}. Run export_training_data.py first.")
    data = pd.read_csv(args.input)
    missing = set(FEATURE_COLUMNS + ["ground_truth"]) - set(data.columns)
    if missing:
        raise SystemExit(f"Training data is missing columns: {', '.join(sorted(missing))}")

    data["ground_truth"] = data["ground_truth"].astype(str).str.upper().str.strip()
    data = data[data["ground_truth"].isin(["FRAUD", "LEGIT"])].copy()
    if len(data) < 2 or data["ground_truth"].nunique() < 2:
        raise SystemExit("Need at least two labelled examples covering both FRAUD and LEGIT to retrain.")

    X = data[FEATURE_COLUMNS].apply(pd.to_numeric, errors="coerce").fillna(0)
    y = (data["ground_truth"] == "FRAUD").astype(int)

    split_idx = max(2, int(len(data) * 0.8))
    X_train, X_valid = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train, y_valid = y.iloc[:split_idx], y.iloc[split_idx:]

    previous_model = _load_previous_model()
    old_metrics = _evaluate(previous_model, X_valid, y_valid) if previous_model is not None else None

    model = XGBClassifier(
        n_estimators=150, max_depth=4, learning_rate=0.08,
        subsample=0.9, colsample_bytree=0.9, eval_metric="logloss", random_state=42,
    )
    model.fit(X_train, y_train)
    new_metrics = _evaluate(model, X_valid, y_valid)

    version = _build_version_tag()
    artifact = {
        "model": model,
        "feature_columns": FEATURE_COLUMNS,
        "label_mapping": {0: "LEGIT", 1: "FRAUD"},
        "model_version": version,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "training_metrics": new_metrics,
    }
    joblib.dump(artifact, args.output)

    history = []
    if METADATA_PATH.exists():
        history = json.loads(METADATA_PATH.read_text(encoding="utf-8"))
    history.append({
        "model_version": version,
        "artifact": str(args.output),
        "trained_at": artifact["trained_at"],
        "metrics": new_metrics,
        "old_metrics": old_metrics,
        "new_metrics": new_metrics,
        "deployed": False,
    })
    METADATA_PATH.write_text(json.dumps(history, indent=2), encoding="utf-8")

    print(f"Trained on {len(data)} analyst labels; model version {version}")
    print(json.dumps({"old": old_metrics, "new": new_metrics}, indent=2))

    if args.deploy:
        joblib.dump(artifact, DEPLOYED_MODEL_PATH)
        history[-1]["deployed"] = True
        history[-1]["deployed_at"] = datetime.now(timezone.utc).isoformat()
        history[-1]["deployment_target"] = str(DEPLOYED_MODEL_PATH)
        METADATA_PATH.write_text(json.dumps(history, indent=2), encoding="utf-8")
        print(f"Deployed model to {DEPLOYED_MODEL_PATH}")


if __name__ == "__main__":
    main()