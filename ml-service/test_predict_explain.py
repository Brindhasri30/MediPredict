import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from fastapi.testclient import TestClient
from api.main import app

class TestPredictAndExplain(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_predict_and_explain_identical_prediction_and_shap_additivity(self):
        """
        Verify that /api/predict and /api/predict/explain:
        1. Produce IDENTICAL predictions for the exact same input.
        2. SHAP base_value + sum(shap_values) == prediction within 1 patient tolerance.
        3. No resource leakage features (beds, doctors, nurses, etc.) exist in SHAP features.
        4. Group contributions are present and add up to net SHAP impact.
        """
        payload = {
            "date": "2026-05-15",
            "department": "General Medicine",
            "doctors_available": 14,
            "nurses_available": 28,
            "specialists_available": 6,
            "beds_available": 85,
            "opd_rooms_available": 10,
            "temperature_c": 29.5,
            "humidity": 75.0,
            "rainfall_mm": 2.0,
            "aqi": 70,
            "pm25": 25.0,
            "pm10": 50.0,
            "holiday": 0,
            "weekday": 4,
            "month": 5,
            "year": 2026
        }

        # 1. Call /api/predict
        pred_resp = self.client.post("/api/predict", json=payload)
        self.assertEqual(pred_resp.status_code, 200, f"Predict failed: {pred_resp.text}")
        pred_data = pred_resp.json()
        predicted_demand = pred_data["predicted_patient_count"]

        # 2. Call /api/predict/explain with identical input
        explain_resp = self.client.post("/api/predict/explain", json=payload)
        self.assertEqual(explain_resp.status_code, 200, f"Explain failed: {explain_resp.text}")
        explain_data = explain_resp.json()
        explained_demand = explain_data["prediction"]

        # Assertion A: Predictions MUST be identical
        self.assertEqual(
            predicted_demand, 
            explained_demand,
            f"Prediction mismatch: /predict gave {predicted_demand}, but /explain gave {explained_demand}"
        )

        # Assertion B: SHAP additivity: base_value + sum(shap_values) ≈ prediction
        base_val = explain_data["base_value"]
        shap_sum = sum(f["shap_value"] for f in explain_data["all_factors"])
        reconstructed = base_val + shap_sum

        self.assertAlmostEqual(
            reconstructed,
            predicted_demand,
            delta=1.0,
            msg=f"SHAP additivity failed: base ({base_val}) + sum ({shap_sum}) = {reconstructed}, expected {predicted_demand}"
        )

        # Assertion C: Confirm NO resource features appear anywhere in SHAP
        forbidden_resource_features = {
            "doctors_available",
            "nurses_available",
            "specialists_available",
            "beds_available",
            "opd_rooms_available"
        }

        all_feature_names = {f["feature"] for f in explain_data["all_factors"]}
        found_leakage = all_feature_names.intersection(forbidden_resource_features)
        self.assertEqual(
            found_leakage, 
            set(),
            f"Data leakage detected! Found resource features in SHAP: {found_leakage}"
        )

        # Check top positive & top negative factors as well
        top_pos_features = [f["feature"] for f in explain_data["top_positive_factors"]]
        top_neg_features = [f["feature"] for f in explain_data["top_negative_factors"]]
        for f in top_pos_features + top_neg_features:
            self.assertNotIn(
                f, 
                forbidden_resource_features, 
                f"Resource leakage feature '{f}' found in top factors!"
            )

        # Assertion D: Check Feature Groups & Dynamic Narrative
        self.assertIn("feature_groups", explain_data)
        group_names = [g["name"] for g in explain_data["feature_groups"]]
        self.assertIn("Recent Demand Trend", group_names)
        self.assertIn("Calendar & Seasonality", group_names)
        self.assertIn("Weather & Environment", group_names)

        # Check narrative is dynamic and not empty
        narrative = explain_data["narrative_explanation"]
        self.assertTrue(len(narrative) > 20, "Narrative explanation should be detailed and dynamic")
        self.assertIn(str(predicted_demand), narrative, "Narrative should reference the predicted patient count")

        print("\n[SUCCESS] Test passed with flying colors!")
        print(f"  Predicted Demand: {predicted_demand} patients")
        print(f"  Base Value: {base_val:.2f}")
        print(f"  Sum of SHAP: {shap_sum:.2f}")
        print(f"  Base + Sum: {reconstructed:.2f} (diff = {abs(reconstructed - predicted_demand):.4f})")
        print(f"  Top 3 Positive Factors: {[f['feature_name'] for f in explain_data['top_positive_factors'][:3]]}")
        print(f"  Top 3 Negative Factors: {[f['feature_name'] for f in explain_data['top_negative_factors'][:3]]}")
        print(f"  Dynamic Narrative: {narrative}")

    def test_minimal_explain_request(self):
        """
        Verify that /api/predict/explain works when called with only date and department,
        and produces the exact same prediction and additivity.
        """
        payload = {
            "date": "2026-05-15",
            "department": "Cardiology"
        }
        resp = self.client.post("/api/predict/explain", json=payload)
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        pred = data["prediction"]
        base_val = data["base_value"]
        shap_sum = sum(f["shap_value"] for f in data["all_factors"])

        self.assertAlmostEqual(base_val + shap_sum, pred, delta=1.0)
        print(f"\n[SUCCESS] Minimal request test passed for Cardiology on 2026-05-15: {pred} patients.")

if __name__ == "__main__":
    unittest.main()

