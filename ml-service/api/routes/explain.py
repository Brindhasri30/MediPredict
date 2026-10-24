from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import pandas as pd
from inference.feature_preparation import feature_preparator
from inference.xgboost_predictor import xgboost_predictor
from inference.shap_explainer import shap_explainer
from inference.schemas import HospitalPredictionRequest

router = APIRouter(prefix="/api", tags=["explain"])

class PredictionExplainRequest(BaseModel):
    department: str
    date: Optional[str] = None
    forecast_date: Optional[str] = None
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
    weekday: Optional[int] = None
    month: Optional[int] = None
    year: Optional[int] = None
    actual_patient_count: Optional[int] = None
    history: Optional[List[Dict[str, Any]]] = None

@router.post("/predict/explain")
async def explain_prediction(request: PredictionExplainRequest):
    target_date = request.date or request.forecast_date
    if not target_date:
        raise HTTPException(status_code=400, detail="Either 'date' or 'forecast_date' is required.")
        
    try:
        # Check if operational inputs exist for future forecasting feature prep
        is_future = request.doctors_available is not None and request.temperature_c is not None
        
        if is_future:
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
            features_df = feature_preparator.prepare_future_features(
                department=request.department,
                forecast_date=target_date,
                custom_history_df=custom_history_df,
                target_date_inputs=target_inputs
            )
        else:
            dt = pd.to_datetime(target_date)
            pred_req = HospitalPredictionRequest(
                date=target_date,
                department=request.department,
                doctors_available=int(request.doctors_available or 14),
                nurses_available=int(request.nurses_available or 28),
                specialists_available=int(request.specialists_available or 6),
                beds_available=int(request.beds_available or 85),
                opd_rooms_available=int(request.opd_rooms_available or 10),
                temperature_c=float(request.temperature_c or 29.5),
                humidity=float(request.humidity or 75.0),
                rainfall_mm=float(request.rainfall_mm or 2.0),
                aqi=int(request.aqi or 70),
                pm25=float(request.pm25 or 25.0),
                pm10=float(request.pm10 or 50.0),
                holiday=int(request.holiday or 0),
                weekday=int(request.weekday if request.weekday is not None else dt.weekday()),
                month=int(request.month if request.month is not None else dt.month),
                year=int(request.year if request.year is not None else dt.year),
                actual_patient_count=request.actual_patient_count
            )
            features_df = feature_preparator.prepare_features(pred_req)
            
        pred = xgboost_predictor.model.predict(features_df)[0]
        predicted_count = max(0, int(round(pred)))
        
        # Guard: SHAP explainer may be disabled if init failed
        if shap_explainer is None or not shap_explainer.is_ready():
            return {
                "prediction": predicted_count,
                "base_value": None,
                "top_positive_factors": [],
                "top_negative_factors": [],
                "all_factors": [],
                "narrative_explanation": "SHAP explanations are currently unavailable (explainer not initialized).",
                "shap_disabled": True
            }
        
        explanation = shap_explainer.explain(features_df, predicted_count)
        if explanation is None:
            return {
                "prediction": predicted_count,
                "base_value": None,
                "top_positive_factors": [],
                "top_negative_factors": [],
                "all_factors": [],
                "narrative_explanation": "SHAP explanations are currently unavailable.",
                "shap_disabled": True
            }
        return explanation
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to calculate SHAP explanation: {str(e)}")
