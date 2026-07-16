from pymongo import MongoClient

client = MongoClient(
    "mongodb://localhost:27017"
)

db = client["fraud_db"]

# Investigation Cases
cases_collection = db["investigations"]

# User Behaviour Profiles
profiles_collection = db["user_profiles"]

# Analyst Feedback (used for retraining)
training_labels_collection = db["training_labels"]

# Authentication users
users_collection = db["users"]