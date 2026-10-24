from datetime import datetime, timezone

from fastapi import APIRouter

router = APIRouter()


@router.get("/health", summary="Health check")
async def health_check():
    """
    Returns the current health status of the MediPredict ML Service.
    Use this endpoint to verify that the service is running correctly.
    """
    return {
        "status": "ok",
        "service": "MediPredict ML Service",
        "version": "0.1.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
