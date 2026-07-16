from pymongo import MongoClient

client = MongoClient(
    "mongodb://localhost:27017"
)

db = client["fraud_db"]

profiles = db["user_profiles"]

for profile in profiles.find():

    print(profile)