"""Export analyst-confirmed labels from MongoDB in model-ready tabular form."""

from datetime import datetime, timezone
from pathlib import Path
import json
import sys

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from database.mongodb.mongo_client import training_labels_collection

FEATURE_COLUMNS = [
    "amount", "xgb_probability", "isolation_score", "risk_score",
    "known_merchant", "transaction_count", "avg_amount",
]
OUTPUT_COLUMNS = ["transaction_id", "user_id", "merchant", *FEATURE_COLUMNS, "ground_truth", "analyst", "timestamp"]
META_OUTPUT = Path(__file__).with_name("training_export_meta.json")


def main():
    documents = list(training_labels_collection.find({}, {"_id": 0}))
    if not documents:
        print("No training labels found; nothing exported.")
        return 0

    frame = pd.DataFrame(documents)
    for column in FEATURE_COLUMNS:
        frame[column] = pd.to_numeric(frame.get(column, 0), errors="coerce").fillna(0)
    frame["known_merchant"] = frame["known_merchant"].astype(bool).astype(int)
    frame["ground_truth"] = frame["ground_truth"].astype(str).str.upper().str.strip()
    frame = frame[frame["ground_truth"].isin(["FRAUD", "LEGIT"])].copy()
    frame = frame.reindex(columns=OUTPUT_COLUMNS)
    output = Path(__file__).with_name("latest_training.csv")
    frame.to_csv(output, index=False)

    metadata = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "row_count": int(len(frame)),
        "feature_columns": FEATURE_COLUMNS,
        "labels": sorted(frame["ground_truth"].astype(str).unique().tolist()),
    }
    META_OUTPUT.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    print(f"Exported {len(frame)} labels to {output}")
    print(f"Wrote metadata to {META_OUTPUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
