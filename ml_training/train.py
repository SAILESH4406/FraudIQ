import joblib
from sklearn.ensemble import IsolationForest
from xgboost import XGBClassifier

from dataset_builder import build_dataset
from features import create_features


def train():

    df = build_dataset()
    df = create_features(df)

    # ------------------------
    # LABEL CREATION (SIMULATION)
    # ------------------------

    df["label"] = (
        df["risk_proxy"] > df["risk_proxy"].median()
    ).astype(int)

    X = df.drop(columns=["label", "user_id"])
    y = df["label"]

    # ------------------------
    # XGBOOST MODEL
    # ------------------------

    xgb = XGBClassifier(
        n_estimators=50,
        max_depth=4,
        learning_rate=0.1,
        eval_metric="logloss"
    )

    xgb.fit(X, y)

    # ------------------------
    # ISOLATION FOREST
    # ------------------------

    iso = IsolationForest(
        contamination=0.1,
        random_state=42
    )

    iso.fit(X)

    # ------------------------
    # SAVE MODELS
    # ------------------------

    joblib.dump(xgb, "models/xgb.pkl")
    joblib.dump(iso, "models/iso.pkl")

    print("Models trained and saved!")


if __name__ == "__main__":
    train()