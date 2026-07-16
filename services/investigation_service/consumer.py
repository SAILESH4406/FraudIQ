import json

from kafka import KafkaConsumer

from database.mongodb.mongo_client import cases_collection
from .investigation_engine import build_case, print_case_summary


consumer = KafkaConsumer(
    "risk_alerts",

    bootstrap_servers="localhost:9092",

    group_id="investigation-service",

    auto_offset_reset="earliest",

    enable_auto_commit=True,

    value_deserializer=lambda message: json.loads(
        message.decode("utf-8")
    ),
)


print("Investigation Service Started...")
print("Listening to topic: risk_alerts")


for message in consumer:

    try:

        txn = message.value

        case = build_case(txn)

        cases_collection.insert_one(case)

        print_case_summary(case)

        print(
            f"[INVESTIGATION] Case created: "
            f"{case.get('case_id')}"
        )

    except Exception as error:

        print(
            f"[INVESTIGATION ERROR] {error}"
        )