import os
import json
import time
import httpx
import pandas as pd

SPRING_BOOT_URL = "http://localhost:8080"
FASTAPI_URL = "http://localhost:8000"
FRONTEND_URL = "http://localhost:5173"

def run_phase13a_validation():
    print("\n==================================================")
    print("    MEDIPREDICT PHASE 13A END-TO-END VALIDATION   ")
    print("==================================================\n")
    
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    results = {}
    
    # 1. PROJECT STRUCTURE CHECK
    print("--- 1. PROJECT STRUCTURE CHECK ---")
    required_paths = [
        os.path.join(project_root, 'frontend'),
        os.path.join(project_root, 'backend'),
        os.path.join(project_root, 'ml-service'),
        os.path.join(project_root, 'dataset', 'MediPredict_hospital_outpatient_dataset.csv'),
        os.path.join(project_root, 'ml-service', 'models', 'xgboost_outpatient_model.json'),
        os.path.join(project_root, 'ml-service', 'models', 'xgboost_features.json'),
        os.path.join(project_root, 'ml-service', 'processed', 'processed_dataset.csv'),
        os.path.join(project_root, 'ml-service', 'processed', 'train.csv'),
        os.path.join(project_root, 'ml-service', 'processed', 'validation.csv'),
        os.path.join(project_root, 'ml-service', 'processed', 'test.csv'),
        os.path.join(project_root, 'ml-service', 'evaluation')
    ]
    
    structure_pass = True
    for path in required_paths:
        exists = os.path.exists(path)
        print(f"Path Check: {os.path.basename(path)} -> {'EXISTS' if exists else 'MISSING'}")
        if not exists:
            structure_pass = False
    results['project_structure'] = 'PASS' if structure_pass else 'FAIL'

    # 2. FASTAPI SERVICE & ENDPOINTS VALIDATION
    print("\n--- 2. FASTAPI SERVICE & ENDPOINTS VALIDATION ---")
    fastapi_endpoints = [
        ("/health", "GET"),
        ("/api/forecast", "GET"),
        ("/api/anomalies", "GET"),
        ("/api/resources", "GET"),
        ("/api/resource-priority", "GET"),
        ("/api/dashboard-summary", "GET"),
        ("/api/departments", "GET")
    ]
    
    fastapi_pass = True
    with httpx.Client(base_url=FASTAPI_URL, timeout=10.0) as client:
        for ep, method in fastapi_endpoints:
            t0 = time.time()
            res = client.get(ep)
            latency = (time.time() - t0) * 1000
            print(f"FastAPI {ep:<25} Status: {res.status_code} ({latency:.1f} ms)")
            if res.status_code != 200:
                fastapi_pass = False
                
    results['fastapi_health'] = 'PASS' if fastapi_pass else 'FAIL'

    # 3. XGBOOST & FEATURE CONFIGURATION VALIDATION
    print("\n--- 3. XGBOOST & FEATURE VALIDATION ---")
    features_file = os.path.join(project_root, 'ml-service', 'models', 'xgboost_features.json')
    model_file = os.path.join(project_root, 'ml-service', 'models', 'xgboost_outpatient_model.json')
    
    with open(features_file, 'r') as f:
        feature_list = json.load(f)
        
    feat_count = len(feature_list)
    print(f"Loaded feature list from xgboost_features.json. Count: {feat_count}")
    model_exists = os.path.exists(model_file)
    print(f"Model file xgboost_outpatient_model.json exists: {model_exists}")
    
    xgb_pass = (feat_count == 34 or feat_count == 33) and model_exists
    results['xgboost_model'] = 'PASS' if xgb_pass else 'FAIL'

    # 4. PHASE 12C OPERATIONAL-AWARE FUTURE FORECAST VALIDATION
    print("\n--- 4. PHASE 12C FUTURE FORECAST VALIDATION ---")
    future_pass = True
    with httpx.Client(base_url=FASTAPI_URL, timeout=10.0) as client:
        # A. Valid request
        valid_payload = {
            "department": "General Medicine",
            "forecast_date": "2026-08-13",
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
            "pm10": 50.0
        }
        res_v = client.post("/api/forecast/future", json=valid_payload)
        print(f"FastAPI Valid Future Forecast Status: {res_v.status_code}")
        if res_v.status_code == 200:
            b = res_v.json()
            print(f"  Predicted Patients: {b.get('predicted_patient_count')}")
            print(f"  Forecast Type: {b.get('forecast_type')}")
            print(f"  Anomaly Label: {b.get('anomaly_label')}")
        else:
            future_pass = False

        # B. Invalid request (missing raw inputs)
        invalid_payload = {
            "department": "General Medicine",
            "forecast_date": "2026-08-13"
        }
        res_inv = client.post("/api/forecast/future", json=invalid_payload)
        print(f"FastAPI Invalid Request Rejection Status: {res_inv.status_code} (Expected 400)")
        if res_inv.status_code != 400:
            future_pass = False
            
    results['future_forecast'] = 'PASS' if future_pass else 'FAIL'

    # 5. SPRING BOOT & DATABASE INTEGRATION VALIDATION
    print("\n--- 5. SPRING BOOT & DATABASE INTEGRATION VALIDATION ---")
    spring_endpoints = [
        ("/api/ml/health", "GET"),
        ("/api/hospital-data", "GET"),
        ("/api/hospital-data/summary", "GET"),
        ("/api/ml/forecast", "GET"),
        ("/api/ml/anomalies", "GET"),
        ("/api/ml/resources", "GET"),
        ("/api/ml/resource-priority", "GET"),
        ("/api/ml/dashboard-summary", "GET"),
        ("/api/ml/departments", "GET")
    ]
    
    spring_pass = True
    with httpx.Client(base_url=SPRING_BOOT_URL, timeout=15.0) as client:
        for ep, method in spring_endpoints:
            t0 = time.time()
            res = client.get(ep)
            latency = (time.time() - t0) * 1000
            print(f"Spring Boot {ep:<30} Status: {res.status_code} ({latency:.1f} ms)")
            if res.status_code != 200:
                spring_pass = False
                
        # Test Spring Boot Future Forecast Endpoint
        sb_future_payload = {
            "department": "Cardiology",
            "forecastDate": "2026-08-13",
            "doctorsAvailable": 10,
            "nursesAvailable": 20,
            "specialistsAvailable": 5,
            "bedsAvailable": 40,
            "opdRoomsAvailable": 8,
            "temperatureC": 27.0,
            "humidity": 65.0,
            "rainfallMm": 0.0,
            "aqi": 55,
            "pm25": 18.0,
            "pm10": 35.0
        }
        res_sb_f = client.post("/api/ml/forecast/future", json=sb_future_payload)
        print(f"Spring Boot POST /api/ml/forecast/future Status: {res_sb_f.status_code}")
        if res_sb_f.status_code != 200:
            spring_pass = False
            
    results['spring_boot'] = 'PASS' if spring_pass else 'FAIL'

    # 6. REACT FRONTEND SERVER VALIDATION
    print("\n--- 6. REACT FRONTEND VALIDATION ---")
    react_pass = True
    try:
        with httpx.Client(base_url=FRONTEND_URL, timeout=5.0) as client:
            res_react = client.get("/")
            print(f"React Server http://localhost:5173 Status: {res_react.status_code}")
            if res_react.status_code != 200:
                react_pass = False
    except Exception as e:
        print(f"React server error: {e}")
        react_pass = False
    results['react_frontend'] = 'PASS' if react_pass else 'FAIL'

    # 7. HISTORICAL BACKTEST ACCURACY VERIFICATION
    print("\n--- 7. HISTORICAL BACKTEST METRICS VERIFICATION ---")
    backtest_metrics_path = os.path.join(project_root, 'ml-service', 'evaluation', 'phase12c_backtest_metrics.json')
    if os.path.exists(backtest_metrics_path):
        with open(backtest_metrics_path, 'r') as f:
            bm = json.load(f)
        print(f"Phase 12C Backtest MAE  : {bm.get('MAE'):.4f}")
        print(f"Phase 12C Backtest RMSE : {bm.get('RMSE'):.4f}")
        print(f"Phase 12C Backtest MAPE : {bm.get('MAPE'):.4f}%")
        print(f"Phase 12C Backtest R2   : {bm.get('R2'):.4f}")
        backtest_pass = bm.get('R2') > 0.95
    else:
        backtest_pass = False
    results['backtest_metrics'] = 'PASS' if backtest_pass else 'FAIL'

    print("\n==================================================")
    print("           VALIDATION SUMMARY RESULTS             ")
    print("==================================================")
    for k, v in results.items():
        print(f"{k:<30}: {v}")
    print("==================================================\n")
    
    return results

if __name__ == "__main__":
    run_phase13a_validation()
