from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import pandas as pd
import logging
import traceback
from inference.feature_preparation import feature_preparator
from inference.xgboost_predictor import xgboost_predictor
from inference.shap_explainer import shap_explainer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["explain"])

class PredictionExplainRequest(BaseModel):
    department: str
    date: Optional[str] = None
    forecast_date: Optional[str] = None
    temperature_c: Optional[float] = None
    humidity: Optional[float] = None
    rainfall_mm: Optional[float] = None
    aqi: Optional[float] = None
    pm25: Optional[float] = None
    pm10: Optional[float] = None
    holiday: Optional[int] = None
    weekday: Optional[int] = None
    month: Optional[int] = None
    year: Optional[int] = None
    history: Optional[List[Dict[str, Any]]] = None
    # Operational resource inputs accepted for backwards compatibility, but NOT used as demand features
    doctors_available: Optional[float] = None
    nurses_available: Optional[float] = None
    specialists_available: Optional[float] = None
    beds_available: Optional[float] = None
    opd_rooms_available: Optional[float] = None
    actual_patient_count: Optional[int] = None

@router.post("/predict/explain")
async def explain_prediction(request: PredictionExplainRequest):
    target_date = request.date or request.forecast_date
    if not target_date:
        raise HTTPException(status_code=400, detail="Either 'date' or 'forecast_date' is required.")
        
    try:
        custom_history_df = pd.DataFrame(request.history) if request.history else None
        
        # Build feature vector using the EXACT same single unified function as /predict
        features_df = feature_preparator.build_feature_vector(
            department=request.department,
            date=target_date,
            temperature_c=request.temperature_c,
            humidity=request.humidity,
            rainfall_mm=request.rainfall_mm,
            aqi=request.aqi,
            pm25=request.pm25,
            pm10=request.pm10,
            holiday=request.holiday,
            weekday=request.weekday,
            month=request.month,
            year=request.year,
            custom_history_df=custom_history_df
        )
        
        # Guard: SHAP explainer fallback if not initialized
        if shap_explainer is None or not shap_explainer.is_ready():
            raw_pred = float(xgboost_predictor.model.predict(features_df)[0])
            predicted_count = max(0, int(round(raw_pred)))
            return {
                "prediction": predicted_count,
                "raw_prediction": round(raw_pred, 2),
                "base_value": None,
                "shap_sum": None,
                "additivity_check_passed": False,
                "feature_groups": [],
                "top_positive_factors": [],
                "top_negative_factors": [],
                "all_factors": [],
                "narrative_explanation": "SHAP explanations are currently unavailable (explainer not initialized).",
                "shap_disabled": True
            }
        
        explanation = shap_explainer.explain(features_df)
        if explanation is None:
            raw_pred = float(xgboost_predictor.model.predict(features_df)[0])
            predicted_count = max(0, int(round(raw_pred)))
            return {
                "prediction": predicted_count,
                "raw_prediction": round(raw_pred, 2),
                "base_value": None,
                "shap_sum": None,
                "additivity_check_passed": False,
                "feature_groups": [],
                "top_positive_factors": [],
                "top_negative_factors": [],
                "all_factors": [],
                "narrative_explanation": "SHAP explanations are currently unavailable.",
                "shap_disabled": True
            }
        return explanation
    except Exception as e:
        logger.error(f"Failed to calculate SHAP explanation: {e}\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate SHAP explanation: {str(e)}")
