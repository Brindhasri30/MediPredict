from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from api.services.data_service import data_service

router = APIRouter(prefix="/api", tags=["anomaly"])


@router.get("/anomalies")
async def get_anomalies(
    department: Optional[str] = Query(None, description="Filter by department name"),
    anomaly_label: Optional[str] = Query(None, description="Filter by anomaly label (NORMAL, PATIENT_SURGE, PATIENT_DROP)"),
    severity: Optional[str] = Query(None, description="Filter by severity (NORMAL, LOW, MEDIUM, HIGH, CRITICAL)")
):
    try:
        records = data_service.get_anomalies(
            department=department,
            anomaly_label=anomaly_label,
            severity=severity
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error reading anomaly data.")

    if not records:
        raise HTTPException(status_code=404, detail="No anomaly records found matching the specified criteria.")

    return records
