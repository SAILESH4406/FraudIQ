# Retraining workflow

This folder contains the analyst-feedback training pipeline.

## Workflow
1. Analyst labels are stored in the MongoDB training_labels collection.
2. export_training_data.py exports a CSV and writes metadata for the training run.
3. retrain_model.py trains a new XGBoost model, calculates validation metrics, records version history, and optionally deploys the artifact.

## Commands
- python retraining/export_training_data.py
- python retraining/retrain_model.py --deploy
