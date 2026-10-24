from pydantic import BaseModel, Field
from typing import Optional

class HospitalPredictionRequest(BaseModel):
    date: str = Field(..., description="Date in YYYY-MM-DD format")
    department: str
    doctors_available: int
    nurses_available: int
    specialists_available: int
    beds_available: int
    opd_rooms_available: int
    temperature_c: float
    humidity: float
    rainfall_mm: float
    aqi: int
    pm25: float
    pm10: float
    holiday: int
    weekday: int
    month: int
    year: int
    actual_patient_count: Optional[int] = Field(None, description="Provide if evaluating historical records")

class HospitalPredictionResponse(BaseModel):
    department: str
    date: str
    predicted_patient_count: int
    actual_patient_count: Optional[int] = None
    prediction_error: Optional[int] = None
    anomaly_label: Optional[str] = None
    severity: Optional[str] = None
    required_doctors: Optional[int] = None
    required_nurses: Optional[int] = None
    required_specialists: Optional[int] = None
    required_beds: Optional[int] = None
    required_opd_rooms: Optional[int] = None
    shap_explanation: Optional[dict] = None
