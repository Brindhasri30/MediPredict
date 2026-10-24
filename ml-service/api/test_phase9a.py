"""
Phase 9A Validation Script for MediPredict FastAPI ML Service
"""

import sys
import os
import hashlib

# Add ml-service directory to Python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from api.main import app

def hash_file(path):
    if not os.path.exists(path):
        return None
    with open(path, 'rb') as f:
        return hashlib.md5(f.read()).hexdigest()

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    preds_dir = os.path.join(base_dir, 'predictions')
    eval_dir = os.path.join(base_dir, 'evaluation')

    # Compute initial hashes of ML files to verify they remain unchanged
    files_to_check = [
        os.path.join(preds_dir, 'xgboost_test_predictions.csv'),
        os.path.join(preds_dir, 'anomaly_detection_results.csv'),
        os.path.join(preds_dir, 'resource_requirements.csv'),
        os.path.join(preds_dir, 'resource_priority.csv'),
        os.path.join(eval_dir, 'model_selection_report.json'),
        os.path.join(eval_dir, 'anomaly_summary.json'),
        os.path.join(eval_dir, 'resource_summary.json'),
        os.path.join(eval_dir, 'resource_optimization_summary.json')
    ]
    initial_hashes = {f: hash_file(f) for f in files_to_check}

    client = TestClient(app)

    # 1. Startup / Health API Test
    res_health = client.get("/health")
    chk_startup = (res_health.status_code == 200)
    chk_health = (res_health.status_code == 200 and res_health.json() == {"status": "UP", "service": "MediPredict ML Service"})

    # 2. Forecast API Test
    res_forecast_all = client.get("/api/forecast")
    res_forecast_param = client.get("/api/forecast?department=Cardiology")
    res_forecast_404 = client.get("/api/forecast?department=NonExistentDepartment")

    chk_forecast = (
        res_forecast_all.status_code == 200 and len(res_forecast_all.json()) > 0 and
        res_forecast_param.status_code == 200 and all(r['department'] == 'Cardiology' for r in res_forecast_param.json()) and
        res_forecast_404.status_code == 404
    )

    # 3. Anomaly API Test
    res_anom_all = client.get("/api/anomalies")
    res_anom_param = client.get("/api/anomalies?severity=CRITICAL")
    res_anom_404 = client.get("/api/anomalies?severity=INVALID_SEVERITY")

    chk_anomaly = (
        res_anom_all.status_code == 200 and len(res_anom_all.json()) > 0 and
        res_anom_param.status_code == 200 and all(r['severity'] == 'CRITICAL' for r in res_anom_param.json()) and
        res_anom_404.status_code == 404
    )

    # 4. Resource API Test
    res_resource_all = client.get("/api/resources")
    res_resource_param = client.get("/api/resources?date=2025-01-01")
    res_resource_404 = client.get("/api/resources?date=2099-12-31")

    chk_resource = (
        res_resource_all.status_code == 200 and len(res_resource_all.json()) > 0 and
        res_resource_param.status_code == 200 and len(res_resource_param.json()) == 6 and
        res_resource_404.status_code == 404
    )

    # 5. Resource Priority API Test
    res_prio_all = client.get("/api/resource-priority")
    res_prio_param = client.get("/api/resource-priority?priority_level=CRITICAL")

    chk_resource_prio = (
        res_prio_all.status_code == 200 and len(res_prio_all.json()) > 0 and
        res_prio_param.status_code == 200 and len(res_prio_param.json()) > 0
    )

    # 6. Dashboard Summary API Test
    res_dashboard = client.get("/api/dashboard-summary")
    dash_json = res_dashboard.json() if res_dashboard.status_code == 200 else {}
    chk_dashboard = (
        res_dashboard.status_code == 200 and
        "forecasting" in dash_json and
        "anomalies" in dash_json and
        "resources" in dash_json and
        "optimization" in dash_json
    )

    # 7. Departments API Test
    res_depts = client.get("/api/departments")
    depts_json = res_depts.json() if res_depts.status_code == 200 else {}
    chk_departments = (
        res_depts.status_code == 200 and
        "departments" in depts_json and
        isinstance(depts_json["departments"], list) and
        len(depts_json["departments"]) > 0 and
        "Cardiology" in depts_json["departments"]
    )

    # 8. CORS Test
    res_cors = client.options(
        "/api/forecast",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET"
        }
    )
    chk_cors = (
        res_cors.headers.get("access-control-allow-origin") in ["http://localhost:5173", "*"] or
        res_health.headers.get("access-control-allow-origin") is not None
    )
    # Also test header on normal GET
    res_cors_get = client.get("/health", headers={"Origin": "http://localhost:5173"})
    if res_cors_get.headers.get("access-control-allow-origin") == "http://localhost:5173" or res_cors_get.headers.get("access-control-allow-origin") == "*":
        chk_cors = True

    # 9. API Documentation Test
    res_docs = client.get("/docs")
    res_openapi = client.get("/openapi.json")
    chk_docs = (res_docs.status_code == 200 and res_openapi.status_code == 200)

    # 10. ML Files Unchanged Verification
    final_hashes = {f: hash_file(f) for f in files_to_check}
    chk_ml_unchanged = (initial_hashes == final_hashes)

    pass_startup = "PASS" if chk_startup else "FAIL"
    pass_health = "PASS" if chk_health else "FAIL"
    pass_forecast = "PASS" if chk_forecast else "FAIL"
    pass_anom = "PASS" if chk_anomaly else "FAIL"
    pass_res = "PASS" if chk_resource else "FAIL"
    pass_prio = "PASS" if chk_resource_prio else "FAIL"
    pass_dash = "PASS" if chk_dashboard else "FAIL"
    pass_dept = "PASS" if chk_departments else "FAIL"
    pass_cors = "PASS" if chk_cors else "FAIL"
    pass_docs = "PASS" if chk_docs else "FAIL"
    pass_ml = "PASS" if chk_ml_unchanged else "FAIL"

    print("========== PHASE 9A CHECK ==========")
    print(f"FastAPI startup: {pass_startup}")
    print(f"Health API: {pass_health}")
    print(f"Forecast API: {pass_forecast}")
    print(f"Anomaly API: {pass_anom}")
    print(f"Resource API: {pass_res}")
    print(f"Resource priority API: {pass_prio}")
    print(f"Dashboard summary API: {pass_dash}")
    print(f"Departments API: {pass_dept}")
    print(f"CORS: {pass_cors}")
    print(f"API documentation: {pass_docs}")
    print(f"ML files unchanged: {pass_ml}")
    print("====================================")


if __name__ == "__main__":
    main()
