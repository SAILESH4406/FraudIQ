import json

from kafka import KafkaConsumer, KafkaProducer

consumer = KafkaConsumer(
    "transactions",
    bootstrap_servers="localhost:9092",
    auto_offset_reset="earliest",
    value_deserializer=lambda m: json.loads(m.decode("utf-8"))
)

producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    value_serializer=lambda v: json.dumps(v).encode("utf-8")
)

print("Feature Service Started...")

for message in consumer:

    transaction = message.value

    amount = transaction["amount"]

    transaction["high_value"] = int(amount > 10000)

    if amount < 5000:
        transaction["amount_bucket"] = "LOW"
    elif amount < 20000:
        transaction["amount_bucket"] = "MEDIUM"
    else:
        transaction["amount_bucket"] = "HIGH"

    producer.send(
        "transaction_features",
        transaction
    )

    print("Processed:", transaction)