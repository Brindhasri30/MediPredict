import httpx

FRONTEND_URL = "http://localhost:5173"
SPRING_BOOT_URL = "http://localhost:8080"
FASTAPI_URL = "http://localhost:8000"

def test_phase14_routes():
    print("\n==================================================")
    print("     MEDIPREDICT PHASE 14 MULTI-PAGE ROUTE TESTS  ")
    print("==================================================\n")

    routes = [
        "/",
        "/dashboard",
        "/forecast",
        "/anomalies",
        "/resources",
        "/historical-data",
        "/dataset",
        "/departments",
        "/model-performance",
        "/performance"
    ]

    with httpx.Client(base_url=FRONTEND_URL, timeout=5.0) as client:
        for route in routes:
            res = client.get(route)
            print(f"React Route {route:<22} Status: {res.status_code}")
            assert res.status_code == 200, f"Route {route} failed with status {res.status_code}"

    print("\nAll 10 multi-page React routes returned HTTP 200 OK!")

    # Verify API architecture isolation
    print("\n--- Verifying Architecture Preservation ---")
    sb_health = httpx.get(f"{SPRING_BOOT_URL}/api/ml/health")
    print(f"Spring Boot ML Health Check Status: {sb_health.status_code} ({sb_health.json()})")
    assert sb_health.status_code == 200

    fa_health = httpx.get(f"{FASTAPI_URL}/health")
    print(f"FastAPI Direct Health Check Status : {fa_health.status_code} ({fa_health.json()})")
    assert fa_health.status_code == 200

    print("\n========== PHASE 14 MULTI-PAGE ROUTE TESTS PASSED ==========\n")

if __name__ == "__main__":
    test_phase14_routes()
