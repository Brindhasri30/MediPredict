from fastapi import APIRouter, HTTPException
from api.services.data_service import data_service

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/dashboard-summary")
async def get_dashboard_summary():
    try:
        summary = data_service.get_dashboard_summary()
        return summary
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error reading dashboard summary data.")


@router.get("/departments")
async def get_departments():
    try:
        departments = data_service.get_departments()
        return {"departments": departments}
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error reading department data.")
