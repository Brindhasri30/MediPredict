import httpx
import os
import json
import pandas as pd

FASTAPI_URL = "http://127.0.0.1:8000"

def test_phase12a_forecasting():
    print("\n--- Running Phase 12A FastAPI Tests ---")
    
    # 1. Test valid future forecast
    payload = {
        "department": "Cardiology",
        "forecast_date": "2026-08-13"
    }
    
    response = httpx.post(f"{FASTAPI_URL}/api/forecast/future", json=payload, timeout=10.0)
    print(f"Status Code: {response.status_code}")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
    
    data = response.json()
    print("Forecast Response:", json.dumps(data, indent=2))
    
    assert data["department"] == "Cardiology"
    assert data["forecast_date"] == "2026-08-13"
    assert "predicted_patient_count" in data
    assert data["forecast_status"] == "NORMAL"
    assert data["anomaly_label"] == "NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED"
    assert data["severity"] == "NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED"
    assert "required_doctors" in data
    assert "required_nurses" in data
    assert "required_specialists" in data
    assert "required_beds" in data
    assert "required_opd_rooms" in data
    assert data["forecast_type"] == "FUTURE"
    
    print("[PASS] Future forecast endpoint test passed.")

    # 2. Test insufficient historical data error handling
    invalid_payload = {
        "department": "NonExistentDept",
        "forecast_date": "2026-08-13"
    }
    err_res = httpx.post(f"{FASTAPI_URL}/api/forecast/future", json=invalid_payload, timeout=10.0)
    print(f"Insufficient Data Status Code: {err_res.status_code}")
    assert err_res.status_code == 400
    assert "Insufficient historical data" in err_res.json()["detail"]
    print("[PASS] Error handling test passed.")

if __name__ == "__main__":
    test_phase12a_forecasting()
