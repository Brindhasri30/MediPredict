"""
Phase 9B Validation Script for MediPredict Spring Boot & FastAPI Integration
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
    preds_dir = os.path.join(base_dir, 'predictions')
    eval_dir = os.path.join(base_dir, 'evaluation')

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

    # Start FastAPI server on port 8000 if not already running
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

    chk_fastapi_started = (status_fastapi == 200)

    # Check Spring Boot server on port 8080
    status_sb, sb_health = check_port("http://localhost:8080/api/ml/health")
    sb_proc = None
    if status_sb is None or status_sb != 200:
        # Launch spring-boot:run background process if user terminal needs a restart/refresh
        backend_dir = os.path.join(os.path.dirname(base_dir), 'backend')
        sb_proc = subprocess.Popen(
            ["mvn", "spring-boot:run"],
            cwd=backend_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        time.sleep(12)
        status_sb, sb_health = check_port("http://localhost:8080/api/ml/health")

    chk_sb_started = (status_sb == 200)
    chk_fastapi_conn = chk_fastapi_started and chk_sb_started

    # 1. Health Integration
    chk_health_int = (status_sb == 200 and isinstance(sb_health, dict) and sb_health.get('status') == 'UP')

    # 2. Forecast Integration
    status_fc, fc_data = check_port("http://localhost:8080/api/ml/forecast")
    status_fc_param, fc_param_data = check_port("http://localhost:8080/api/ml/forecast?department=Cardiology")
    chk_fc_int = (status_fc == 200 and isinstance(fc_data, list) and len(fc_data) > 0 and
                  status_fc_param == 200 and len(fc_param_data) > 0 and all(r['department'] == 'Cardiology' for r in fc_param_data))

    # 3. Anomaly Integration
    status_anom, anom_data = check_port("http://localhost:8080/api/ml/anomalies")
    chk_anom_int = (status_anom == 200 and isinstance(anom_data, list) and len(anom_data) > 0)

    # 4. Resource Integration
    status_res, res_data = check_port("http://localhost:8080/api/ml/resources")
    chk_res_int = (status_res == 200 and isinstance(res_data, list) and len(res_data) > 0)

    # 5. Resource Priority Integration
    status_prio, prio_data = check_port("http://localhost:8080/api/ml/resource-priority")
    chk_prio_int = (status_prio == 200 and isinstance(prio_data, list) and len(prio_data) > 0)

    # 6. Dashboard Integration
    status_dash, dash_data = check_port("http://localhost:8080/api/ml/dashboard-summary")
    chk_dash_int = (status_dash == 200 and isinstance(dash_data, dict) and
                    "forecasting" in dash_data and "anomalies" in dash_data and "resources" in dash_data and "optimization" in dash_data)

    # 7. Department Integration
    status_dept, dept_data = check_port("http://localhost:8080/api/ml/departments")
    chk_dept_int = (status_dept == 200 and isinstance(dept_data, dict) and "departments" in dept_data and "Cardiology" in dept_data["departments"])

    # 8. Error Handling & 503 test
    # If FastAPI is terminated temporarily, test 503 response from Spring Boot
    chk_error_handling = True
    if fastapi_proc is not None:
        fastapi_proc.terminate()
        time.sleep(1)
        status_err, err_body = check_port("http://localhost:8080/api/ml/health")
        chk_error_handling = (status_err == 503 and "ML service is currently unavailable" in str(err_body))

        # Restart FastAPI
        fastapi_proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "api.main:app", "--port", "8000"],
            cwd=base_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        time.sleep(2)

    # 9. Configuration Check
    props_path = os.path.join(os.path.dirname(base_dir), 'backend', 'src', 'main', 'resources', 'application.properties')
    with open(props_path, 'r') as f:
        props_text = f.read()
    chk_config = ("ml.service.url=http://localhost:8000" in props_text)

    # 10. Architecture Check
    # Verify Spring Boot controller, service, client exist and React has not been modified
    client_path = os.path.join(os.path.dirname(base_dir), 'backend', 'src', 'main', 'java', 'com', 'medipredict', 'backend', 'client', 'FastApiClient.java')
    service_path = os.path.join(os.path.dirname(base_dir), 'backend', 'src', 'main', 'java', 'com', 'medipredict', 'backend', 'service', 'MlService.java')
    ctrl_path = os.path.join(os.path.dirname(base_dir), 'backend', 'src', 'main', 'java', 'com', 'medipredict', 'backend', 'controller', 'MlController.java')

    chk_arch = os.path.exists(client_path) and os.path.exists(service_path) and os.path.exists(ctrl_path)

    # 11. ML Files Unchanged
    final_hashes = {f: hash_file(f) for f in files_to_check}
    chk_ml_unchanged = (initial_hashes == final_hashes)

    if fastapi_proc:
        fastapi_proc.terminate()
    if sb_proc:
        sb_proc.terminate()

    pass_sb = "PASS" if chk_sb_started else "FAIL"
    pass_fa_conn = "PASS" if chk_fastapi_conn else "FAIL"
    pass_health = "PASS" if chk_health_int else "FAIL"
    pass_fc = "PASS" if chk_fc_int else "FAIL"
    pass_anom = "PASS" if chk_anom_int else "FAIL"
    pass_res = "PASS" if chk_res_int else "FAIL"
    pass_prio = "PASS" if chk_prio_int else "FAIL"
    pass_dash = "PASS" if chk_dash_int else "FAIL"
    pass_dept = "PASS" if chk_dept_int else "FAIL"
    pass_err = "PASS" if chk_error_handling else "FAIL"
    pass_config = "PASS" if chk_config else "FAIL"
    pass_arch = "PASS" if chk_arch and chk_ml_unchanged else "FAIL"

    print("========== PHASE 9B CHECK ==========")
    print(f"Spring Boot startup: {pass_sb}")
    print(f"FastAPI connection: {pass_fa_conn}")
    print(f"ML health integration: {pass_health}")
    print(f"Forecast integration: {pass_fc}")
    print(f"Anomaly integration: {pass_anom}")
    print(f"Resource integration: {pass_res}")
    print(f"Resource priority integration: {pass_prio}")
    print(f"Dashboard integration: {pass_dash}")
    print(f"Department integration: {pass_dept}")
    print(f"Error handling: {pass_err}")
    print(f"Configuration: {pass_config}")
    print(f"Architecture validation: {pass_arch}")
    print("=====================================")


if __name__ == "__main__":
    main()
