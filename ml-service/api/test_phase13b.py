import httpx
import json

SPRING_BOOT_URL = "http://localhost:8080"
FASTAPI_URL = "http://localhost:8000"
FRONTEND_URL = "http://localhost:5173"

def test_phase13b():
    print("\n==================================================")
    print("      MEDIPREDICT PHASE 13B DASHBOARD TESTS       ")
    print("==================================================\n")

    # 1. Test React Frontend Server
    res_react = httpx.get(FRONTEND_URL, timeout=5.0)
    print(f"1. React Dashboard UI Status          : {res_react.status_code}")
    assert res_react.status_code == 200, "React frontend server is down."

    # 2. Test Health APIs
    res_sb_h = httpx.get(f"{SPRING_BOOT_URL}/api/ml/health", timeout=5.0)
    print(f"2. Spring Boot ML Health Status       : {res_sb_h.status_code} ({res_sb_h.json()})")
    assert res_sb_h.status_code == 200

    # 3. Test Departments API
    res_depts = httpx.get(f"{SPRING_BOOT_URL}/api/ml/departments", timeout=5.0)
    print(f"3. Spring Boot Departments Status     : {res_depts.status_code}")
    assert res_depts.status_code == 200

    # 4. Test Demand Forecast API
    res_fc = httpx.get(f"{SPRING_BOOT_URL}/api/ml/forecast", timeout=5.0)
    print(f"4. Spring Boot Forecast API Status    : {res_fc.status_code} ({len(res_fc.json())} records)")
    assert res_fc.status_code == 200

    # 5. Test Anomaly Detection API
    res_an = httpx.get(f"{SPRING_BOOT_URL}/api/ml/anomalies", timeout=5.0)
    print(f"5. Spring Boot Anomalies API Status   : {res_an.status_code} ({len(res_an.json())} records)")
    assert res_an.status_code == 200

    # 6. Test Resource Optimization API
    res_res = httpx.get(f"{SPRING_BOOT_URL}/api/ml/resources", timeout=5.0)
    print(f"6. Spring Boot Resources API Status   : {res_res.status_code} ({len(res_res.json())} records)")
    assert res_res.status_code == 200

    # 7. Test Resource Priority API
    res_prio = httpx.get(f"{SPRING_BOOT_URL}/api/ml/resource-priority", timeout=5.0)
    print(f"7. Spring Boot Resource Priority      : {res_prio.status_code} ({len(res_prio.json())} records)")
    assert res_prio.status_code == 200

    # 8. Test Future Forecast API (Operational-Aware)
    future_payload = {
        "department": "General Medicine",
        "forecastDate": "2026-08-14",
        "doctorsAvailable": 14,
        "nursesAvailable": 28,
        "specialistsAvailable": 6,
        "bedsAvailable": 85,
        "opdRoomsAvailable": 10,
        "temperatureC": 29.5,
        "humidity": 75.0,
        "rainfallMm": 2.0,
        "aqi": 70,
        "pm25": 25.0,
        "pm10": 50.0
    }
    res_fut = httpx.post(f"{SPRING_BOOT_URL}/api/ml/forecast/future", json=future_payload, timeout=10.0)
    print(f"8. Spring Boot Future Forecast Status : {res_fut.status_code}")
    print(f"   Response Payload: {json.dumps(res_fut.json(), indent=2)}")
    assert res_fut.status_code == 200

    print("\n========== ALL PHASE 13B UI & INTEGRATION TESTS PASSED ==========\n")

if __name__ == "__main__":
    test_phase13b()
