from fastapi import APIRouter, HTTPException
from inference.schemas import HospitalPredictionRequest, HospitalPredictionResponse
from inference.feature_preparation import feature_preparator
from inference.xgboost_predictor import xgboost_predictor

router = APIRouter(prefix="/api", tags=["prediction"])

@router.post("/predict", response_model=HospitalPredictionResponse)
async def predict(request: HospitalPredictionRequest):
    try:
        # Prepare Features using the ONE unified function
        features_df = feature_preparator.build_feature_vector(
            department=request.department,
            date=request.date,
            temperature_c=request.temperature_c,
            humidity=request.humidity,
            rainfall_mm=request.rainfall_mm,
            aqi=request.aqi,
            pm25=request.pm25,
            pm10=request.pm10,
            holiday=request.holiday,
            weekday=request.weekday,
            month=request.month,
            year=request.year
        )
        
        # Predict (predicts patient count, calculates post-forecast resources & anomalies)
        response = xgboost_predictor.predict(request, features_df)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")
