import httpx
import os
import json

FASTAPI_URL = "http://127.0.0.1:8000"

def test_phase12c():
    print("\n--- Running Phase 12C FastAPI Tests ---")
    
    # 1. Test valid operational-aware future forecast
    payload = {
        "department": "General Medicine",
        "forecast_date": "2026-08-13",
        "doctors_available": 12,
        "nurses_available": 24,
        "specialists_available": 5,
        "beds_available": 80,
        "opd_rooms_available": 8,
        "temperature_c": 29.5,
        "humidity": 78.0,
        "rainfall_mm": 4.2,
        "aqi": 82,
        "pm25": 35.4,
        "pm10": 61.2
    }
    
    res = httpx.post(f"{FASTAPI_URL}/api/forecast/future", json=payload, timeout=10.0)
    print(f"Valid Request Status: {res.status_code}")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    
    data = res.json()
    print("Forecast Response:", json.dumps(data, indent=2))
    assert data["department"] == "General Medicine"
    assert data["forecast_date"] == "2026-08-13"
    assert "predicted_patient_count" in data
    assert data["forecast_status"] == "NORMAL"
    assert data["anomaly_label"] == "NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED"
    assert data["required_doctors"] > 0
    assert data["required_beds"] > 0
    print("[PASS] Operational-aware forecast endpoint test passed.")

    # 2. Test missing operational/weather input validation
    invalid_payload = {
        "department": "General Medicine",
        "forecast_date": "2026-08-13"
        # missing operational & weather inputs
    }
    err_res = httpx.post(f"{FASTAPI_URL}/api/forecast/future", json=invalid_payload, timeout=10.0)
    print(f"Missing Inputs Status Code: {err_res.status_code}")
    assert err_res.status_code == 400
    assert "Required future operational and weather inputs are missing" in err_res.json()["detail"]
    print("[PASS] Missing input validation test passed.")

if __name__ == "__main__":
    test_phase12c()
