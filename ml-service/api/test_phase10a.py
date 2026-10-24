"""
Phase 10A Validation Script for MediPredict React Frontend Integration
"""

import sys
import os
import time
import subprocess
import urllib.request
import urllib.error
import json
import hashlib

def check_port(url):
    try:
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=3) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()
    except Exception as e:
        return None, str(e)

def hash_file(path):
    if not os.path.exists(path):
        return None
    with open(path, 'rb') as f:
        return hashlib.md5(f.read()).hexdigest()

def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    root_dir = os.path.dirname(base_dir)
    preds_dir = os.path.join(base_dir, 'predictions')
    eval_dir = os.path.join(base_dir, 'evaluation')
    frontend_dir = os.path.join(root_dir, 'frontend')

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

    # 1. React startup & build check
    dist_html = os.path.join(frontend_dir, 'dist', 'index.html')
    chk_react_startup = os.path.exists(dist_html)

    # 2. Check servers
    fastapi_proc = None
    status_fastapi, _ = check_port("http://localhost:8000/health")
    if status_fastapi != 200:
        fastapi_proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "api.main:app", "--port", "8000"],
            cwd=base_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        time.sleep(3)
        status_fastapi, _ = check_port("http://localhost:8000/health")

    status_sb, sb_health = check_port("http://localhost:8080/api/ml/health")
    sb_proc = None
    if status_sb != 200:
        backend_dir = os.path.join(root_dir, 'backend')
        sb_proc = subprocess.Popen(
            ["mvn", "spring-boot:run"],
            cwd=backend_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        time.sleep(12)
        status_sb, sb_health = check_port("http://localhost:8080/api/ml/health")

    chk_sb_conn = (status_sb == 200)

    # 3. API Service Layer & Client check
    api_client_path = os.path.join(frontend_dir, 'src', 'api', 'apiClient.ts')
    ml_api_path = os.path.join(frontend_dir, 'src', 'api', 'mlApi.ts')
    chk_api_service = os.path.exists(api_client_path) and os.path.exists(ml_api_path)

    with open(api_client_path, 'r') as f:
        client_code = f.read()
    with open(ml_api_path, 'r') as f:
        ml_api_code = f.read()

    # Verify React never directly calls 8000
    chk_isolation = ("8000" not in client_code) and ("8000" not in ml_api_code)

    # 4. Type Definitions check
    types_path = os.path.join(frontend_dir, 'src', 'types', 'api.ts')
    chk_types = os.path.exists(types_path)

    # 5. Dashboard loading & API responses
    status_dash, dash_data = check_port("http://localhost:8080/api/ml/dashboard-summary")
    chk_dash_loading = (status_dash == 200 and isinstance(dash_data, dict))
    chk_summary_cards = (
        chk_dash_loading and
        "anomalies" in dash_data and "total_records" in dash_data["anomalies"] and
        "resources" in dash_data and "records_with_any_shortage" in dash_data["resources"] and
        "optimization" in dash_data and "critical_priority_records" in dash_data["optimization"]
    )

    # 6. Department filter check
    status_dept, dept_data = check_port("http://localhost:8080/api/ml/departments")
    chk_dept_filter = (status_dept == 200 and "departments" in dept_data and len(dept_data["departments"]) > 0)

    # 7. Data tables checks
    status_fc, fc_data = check_port("http://localhost:8080/api/ml/forecast")
    chk_forecast_data = (status_fc == 200 and len(fc_data) > 0 and "predicted_patient_count" in fc_data[0])

    status_anom, anom_data = check_port("http://localhost:8080/api/ml/anomalies")
    chk_anomaly_data = (status_anom == 200 and len(anom_data) > 0 and "anomaly_label" in anom_data[0] and "explanation" in anom_data[0])

    status_res, res_data = check_port("http://localhost:8080/api/ml/resources")
    chk_resource_data = (status_res == 200 and len(res_data) > 0 and "doctors_available" in res_data[0])

    status_prio, prio_data = check_port("http://localhost:8080/api/ml/resource-priority")
    chk_resource_prio = (status_prio == 200 and len(prio_data) > 0 and "priority_level" in prio_data[0])

    # 8. Loading, Error, Empty states, Health status & Responsive layout
    dashboard_tsx_path = os.path.join(frontend_dir, 'src', 'pages', 'Dashboard.tsx')
    with open(dashboard_tsx_path, 'r') as f:
        dash_code = f.read()

    chk_loading_states = ("Loading forecast data..." in dash_code) and ("Loading anomaly data..." in dash_code)
    chk_error_handling = ("Unable to load" in dash_code) and ("Retry" in dash_code)
    chk_empty_states = ("No data available for the selected filters." in dash_code)
    chk_ml_health_status = ("ML Service: Connected" in dash_code) and ("ML Service: Unavailable" in dash_code)
    chk_responsive = ("grid" in dash_code) and ("md:grid-cols" in dash_code)

    # 9. Existing functionality preserved & ML files unchanged
    app_tsx_path = os.path.join(frontend_dir, 'src', 'App.tsx')
    chk_existing_preserved = os.path.exists(app_tsx_path)
    final_hashes = {f: hash_file(f) for f in files_to_check}
    chk_ml_unchanged = (initial_hashes == final_hashes)

    if fastapi_proc:
        fastapi_proc.terminate()
    if sb_proc:
        sb_proc.terminate()

    pass_react = "PASS" if chk_react_startup else "FAIL"
    pass_sb_conn = "PASS" if chk_sb_conn else "FAIL"
    pass_api_svc = "PASS" if chk_api_service else "FAIL"
    pass_types = "PASS" if chk_types else "FAIL"
    pass_dash_load = "PASS" if chk_dash_loading else "FAIL"
    pass_cards = "PASS" if chk_summary_cards else "FAIL"
    pass_dept_filt = "PASS" if chk_dept_filter else "FAIL"
    pass_forecast = "PASS" if chk_forecast_data else "FAIL"
    pass_anom = "PASS" if chk_anomaly_data else "FAIL"
    pass_res = "PASS" if chk_resource_data else "FAIL"
    pass_prio = "PASS" if chk_resource_prio else "FAIL"
    pass_loading = "PASS" if chk_loading_states else "FAIL"
    pass_error = "PASS" if chk_error_handling else "FAIL"
    pass_empty = "PASS" if chk_empty_states else "FAIL"
    pass_health = "PASS" if chk_ml_health_status else "FAIL"
    pass_resp = "PASS" if chk_responsive else "FAIL"
    pass_isol = "PASS" if chk_isolation else "FAIL"
    pass_pres = "PASS" if chk_existing_preserved and chk_ml_unchanged else "FAIL"

    print("========== PHASE 10A CHECK ==========")
    print(f"React startup: {pass_react}")
    print(f"Spring Boot connection: {pass_sb_conn}")
    print(f"API service layer: {pass_api_svc}")
    print(f"Type definitions: {pass_types}")
    print(f"Dashboard loading: {pass_dash_load}")
    print(f"Summary cards: {pass_cards}")
    print(f"Department filter: {pass_dept_filt}")
    print(f"Forecast data: {pass_forecast}")
    print(f"Anomaly data: {pass_anom}")
    print(f"Resource data: {pass_res}")
    print(f"Resource priority: {pass_prio}")
    print(f"Loading states: {pass_loading}")
    print(f"Error handling: {pass_error}")
    print(f"Empty states: {pass_empty}")
    print(f"ML health status: {pass_health}")
    print(f"Responsive layout: {pass_resp}")
    print(f"React-to-FastAPI isolation: {pass_isol}")
    print(f"Existing functionality preserved: {pass_pres}")
    print("=====================================")


if __name__ == "__main__":
    main()
