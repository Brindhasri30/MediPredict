import sys
import os
import json
import pandas as pd
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from inference.schemas import HospitalPredictionRequest
from inference.feature_preparation import feature_preparator

def run_test():
    print("Testing Feature Consistency...")
    
    # Expected
    features_path = os.path.join(os.path.dirname(__file__), 'models', 'xgboost_features.json')
    with open(features_path, 'r') as f:
        expected_features = json.load(f)
        
    req = HospitalPredictionRequest(
        date="2023-12-01",
        department="Cardiology",
        doctors_available=5,
        nurses_available=10,
        specialists_available=2,
        beds_available=30,
        opd_rooms_available=4,
        temperature_c=28.5,
        humidity=72.0,
        rainfall_mm=4.2,
        aqi=82,
        pm25=31.5,
        pm10=58.0,
        holiday=0,
        weekday=4,
        month=12,
        year=2023,
        actual_patient_count=150
    )
    
    features_df = feature_preparator.prepare_features(req)
    actual_features = list(features_df.columns)
    
    # Verifications
    print(f"Training feature count: {len(expected_features)}")
    print(f"Inference feature count: {len(actual_features)}")
    assert len(expected_features) == len(actual_features), "Feature count mismatch!"
    
    for i, (exp, act) in enumerate(zip(expected_features, actual_features)):
        if exp != act:
            print(f"Mismatch at index {i}: Expected {exp}, got {act}")
            sys.exit(1)
            
    print("Feature consistency: PASS")
    print("Feature count consistency: PASS")
    print("Feature order consistency: PASS")
    
if __name__ == '__main__':
    run_test()
