from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List, Dict, Any
from pydantic import BaseModel
import pandas as pd
import traceback
import logging
from api.services.data_service import data_service
from inference.feature_preparation import feature_preparator
from inference.xgboost_predictor import xgboost_predictor

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["forecast"])


class FutureForecastRequest(BaseModel):
    department: str
    forecast_date: str
    doctors_available: Optional[float] = None
    nurses_available: Optional[float] = None
    specialists_available: Optional[float] = None
    beds_available: Optional[float] = None
    opd_rooms_available: Optional[float] = None
    temperature_c: Optional[float] = None
    humidity: Optional[float] = None
    rainfall_mm: Optional[float] = None
    aqi: Optional[float] = None
    pm25: Optional[float] = None
    pm10: Optional[float] = None
    holiday: Optional[int] = 0
    history: Optional[List[Dict[str, Any]]] = None


@router.get("/forecast")
async def get_forecast(
    department: Optional[str] = Query(None, description="Filter by department name"),
    date: Optional[str] = Query(None, description="Filter by date (YYYY-MM-DD)")
):
    try:
        records = data_service.get_forecasts(department=department, date=date)
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Internal server error reading forecast data.")

    if not records:
        raise HTTPException(status_code=404, detail="No forecast records found matching the specified criteria.")

    return records


@router.post("/forecast/future")
async def forecast_future(request: FutureForecastRequest):
    try:
        custom_history_df = pd.DataFrame(request.history) if request.history else None
        target_inputs = {
            'doctors_available': request.doctors_available,
            'nurses_available': request.nurses_available,
            'specialists_available': request.specialists_available,
            'beds_available': request.beds_available,
            'opd_rooms_available': request.opd_rooms_available,
            'temperature_c': request.temperature_c,
            'humidity': request.humidity,
            'rainfall_mm': request.rainfall_mm,
            'aqi': request.aqi,
            'pm25': request.pm25,
            'pm10': request.pm10,
            'holiday': request.holiday
        }
        # Remove None values so feature_preparator uses historical defaults
        target_inputs = {k: v for k, v in target_inputs.items() if v is not None}
        
        features_df = feature_preparator.prepare_future_features(
            department=request.department,
            forecast_date=request.forecast_date,
            custom_history_df=custom_history_df,
            target_date_inputs=target_inputs
        )
        forecast_res = xgboost_predictor.predict_future(
            department=request.department,
            forecast_date=request.forecast_date,
            features_df=features_df
        )
        return forecast_res
    except ValueError as e:
        logger.error(f"ValueError in forecast_future: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Exception in forecast_future: {e}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Future forecasting failed: {str(e)}")


