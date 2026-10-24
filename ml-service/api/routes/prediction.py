from fastapi import APIRouter, HTTPException
from inference.schemas import HospitalPredictionRequest, HospitalPredictionResponse
from inference.feature_preparation import feature_preparator
from inference.xgboost_predictor import xgboost_predictor

router = APIRouter(prefix="/api", tags=["prediction"])

@router.post("/predict", response_model=HospitalPredictionResponse)
async def predict(request: HospitalPredictionRequest):
    try:
        # 1. Prepare Features (time, encoding, historical lag/rolling)
        features_df = feature_preparator.prepare_features(request)
        
        # 2. Predict (predicts patient count, calculates resources & anomalies if history available)
        response = xgboost_predictor.predict(request, features_df)
        
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
