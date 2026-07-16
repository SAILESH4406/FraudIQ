from pymongo import MongoClient
import pandas as pd

client = MongoClient("mongodb://localhost:27017")
db = client["fraud_db"]

collection = db["user_profiles"]

def build_dataset():

    data = []

    for user in collection.find():

        data.append({
            "user_id": user["user_id"],
            "avg_amount": user["avg_amount"],
            "transaction_count": user["transaction_count"],
            "total_amount": user["total_amount"],
            "num_merchants": len(user["trusted_merchants"])
        })

    df = pd.DataFrame(data)

    print("Dataset created:", df.shape)

    return df


if __name__ == "__main__":
    build_dataset()