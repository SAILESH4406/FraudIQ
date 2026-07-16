import unittest

from services.risk_service.risk_engine import calculate_risk


class RiskEngineTests(unittest.TestCase):
    def test_calculate_risk_combines_ml_with_business_rules(self):
        txn = {
            "xgb_probability": 0.95,
            "isolation_score": 0.92,
            "amount": 120000,
            "user_avg_amount": 1000,
            "known_merchant": False,
            "timestamp": "2026-07-14T02:30:00+00:00",
            "location": "London",
            "known_location": False,
            "device": "Web",
            "new_device": True,
            "velocity_count": 6,
            "failed_attempt_count": 4,
            "is_foreign": True,
            "new_ip": True,
            "impossible_travel": True,
            "previous_location": "Bangalore",
        }

        result = calculate_risk(txn)

        self.assertIn("risk_score", result)
        self.assertIn("severity", result)
        self.assertIn("priority", result)
        self.assertIn("risk_breakdown", result)
        self.assertIn("explanations", result)
        self.assertIn("business_rules", result["risk_breakdown"])
        self.assertTrue(
            any(
                "New device" in explanation["reason"]
                or "Velocity" in explanation["reason"]
                or "Multiple failed attempts" in explanation["reason"]
                or "Impossible travel" in explanation["reason"]
                or "Foreign transaction" in explanation["reason"]
                for explanation in result["explanations"]
            )
        )


if __name__ == "__main__":
    unittest.main()
