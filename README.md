# Enterprise Fraud Intelligence Platform

Real-time fraud detection and investigation workspace demonstrating the full ML lifecycle: Kafka transaction ingestion, behavioural enrichment, ensemble inference, explainable risk scoring, analyst resolution, and retraining-ready feedback.

## Architecture

```text
Transaction producer
  -> Kafka: transaction_features -> User Profile Service
  -> Kafka: profile_enriched_transactions -> Fraud Engine (XGBoost + Isolation Forest)
  -> Kafka: fraud_scores -> Risk Service (rules + explainability)
  -> Kafka: risk_alerts -> Investigation Service -> MongoDB + FastAPI/WebSocket
  -> React analyst dashboard -> analyst resolution -> training_labels -> retraining
```

## Capabilities

- Ensemble fraud scoring with XGBoost probability and Isolation Forest anomaly score.
- Explainable risk breakdown, severity and priority routing.
- MongoDB-backed cases with assignment, notes, resolution and analyst audit data.
- Live WebSocket alerts with automatic reconnect.
- RBAC demo accounts: `admin/admin123` and `analyst/analyst123`.
- Analytics for severity, outcomes, timeline, top users and merchants.
- Idempotent analyst feedback capture: correcting a case resolution updates its label instead of creating conflicting samples.

## Prerequisites

- Python 3.10+
- Node.js 18+
- Docker Desktop (Kafka, ZooKeeper and MongoDB)

Install Python dependencies used by the services if they are not present:

```powershell
pip install fastapi uvicorn pymongo kafka-python pandas scikit-learn xgboost joblib faker
```

## Run locally

Start infrastructure from the repository root:

```powershell
docker compose up -d
```

Use separate terminals, from the repository root, to start the API and pipeline services:

```powershell
uvicorn services.investigation_service.api:app --reload
python -m services.feature_service.consumer
python -m services.user_profile_service.consumer
python -m services.fraud_engine.consumer
python -m services.risk_service.consumer
python -m services.investigation_service.consumer
python -m services.transaction_service.producer
```

Start the dashboard:

```powershell
cd dashboard
npm install
npm start
```

The API is served at `http://127.0.0.1:8000`; the React app normally opens at `http://localhost:3000`.

## Analyst feedback and retraining

When an analyst marks a case **Fraud** or **Legit**, the investigation service closes the case and upserts one `training_labels` document containing transaction fields, model scores, behavioural features, prediction, analyst identity, ground truth, and timestamp.

Export approved labels and train a candidate model:

```powershell
python retraining/export_training_data.py
python retraining/retrain_model.py
```

The export writes `retraining/latest_training.csv`. The training command writes `retraining/new_xgboost.pkl` and requires examples for both `FRAUD` and `LEGIT`. Candidate models are deliberately not hot-swapped; validate and promote them through your deployment process.

## Main APIs

`GET /cases`, `GET /profiles`, `GET /metrics`, `GET /analytics`  
`PUT /cases/{id}/assign`, `PUT /cases/{id}/notes`, `PUT /cases/{id}/status`, `PUT /cases/{id}/resolution`  
`GET /cases/{id}/explanations`, `WS /ws`

## Data collections

- `investigations`: cases, risk data, assignments, notes and resolution.
- `user_profiles`: behavioural aggregates and trusted merchants.
- `training_labels`: analyst-confirmed supervised-learning labels.

## Verification checklist

1. Confirm transactions create cases and appear in the dashboard.
2. Open a case, add notes, assign an analyst, and resolve it as Fraud or Legit.
3. Confirm the case is closed and one corresponding `training_labels` record exists.
4. Run the export, then retrain only after labels include both outcomes.
