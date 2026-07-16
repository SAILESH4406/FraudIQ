from pymongo import MongoClient

client = MongoClient(
    "mongodb://localhost:27017"
)

db = client["fraud_db"]

cases_collection = db["investigations"]

count = cases_collection.count_documents({})

print(
    f"Documents Found: {count}"
)