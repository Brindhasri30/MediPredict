from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from api.services.data_service import data_service

router = APIRouter(prefix="/api", tags=["resource"])


@router.get("/resources")
async def get_resources(
    department: Optional[str] = Query(None, description="Filter by department name"),
    date: Optional[str] = Query(None, description="Filter by date (YYYY-MM-DD)")
):
    try:
        records = data_service.get_resources(department=department, date=date)
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error reading resource requirements data.")

    if not records:
        raise HTTPException(status_code=404, detail="No resource records found matching the specified criteria.")

    return records


@router.get("/resource-priority")
async def get_resource_priority(
    department: Optional[str] = Query(None, description="Filter by department name"),
    priority_level: Optional[str] = Query(None, description="Filter by priority level (LOW, MEDIUM, HIGH, CRITICAL)")
):
    try:
        records = data_service.get_resource_priorities(department=department, priority_level=priority_level)
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error reading resource priority data.")

    if not records:
        raise HTTPException(status_code=404, detail="No resource priority records found matching the specified criteria.")

    return records
