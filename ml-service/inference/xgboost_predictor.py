import os
import json
import math
import numpy as np
import pandas as pd
import xgboost as xgb
from .schemas import HospitalPredictionRequest, HospitalPredictionResponse
from .shap_explainer import shap_explainer

class XGBoostPredictor:
    def __init__(self):
        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
        self.model_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_outpatient_model.json')
        self.rules_path = os.path.join(project_root, 'ml-service', 'resource_optimization', 'resource_rules.json')
        self.anomaly_summary_path = os.path.join(project_root, 'ml-service', 'predictions', 'xgboost_test_predictions.csv')
        
        # 1. Load Model
        if not os.path.exists(self.model_path):
            raise FileNotFoundError(f"Model file missing at {self.model_path}")
        self.model = xgb.XGBRegressor()
        self.model.load_model(self.model_path)
        
        # 2. Load Resource Rules
        if not os.path.exists(self.rules_path):
            raise FileNotFoundError(f"Resource rules missing at {self.rules_path}")
        with open(self.rules_path, 'r') as f:
            self.rules = json.load(f)
            
        self.doctor_ratio = self.rules.get('doctor_ratio', 25)
        self.nurse_ratio = self.rules.get('nurse_ratio', 10)
        self.specialist_ratio = self.rules.get('specialist_ratio', 50)
        self.bed_ratio = self.rules.get('bed_ratio', 8)
        self.opd_room_ratio = self.rules.get('opd_room_ratio', 30)
        
        # 3. Load Anomaly Thresholds dynamically
        self.dept_stats = {}
        if os.path.exists(self.anomaly_summary_path):
            df_preds = pd.read_csv(self.anomaly_summary_path)
            df_preds['prediction_error'] = df_preds['actual_patient_count'] - df_preds['predicted_patient_count']
            df_preds['absolute_error'] = df_preds['prediction_error'].abs()
            for dept in df_preds['department'].unique():
                dept_abs_errors = df_preds.loc[df_preds['department'] == dept, 'absolute_error']
                q1 = np.percentile(dept_abs_errors, 25)
                q3 = np.percentile(dept_abs_errors, 75)
                iqr = q3 - q1
                threshold = q3 + 1.5 * iqr
                self.dept_stats[dept] = {'Q1': q1, 'Q3': q3, 'IQR': iqr, 'threshold': threshold}

    def predict(self, req: HospitalPredictionRequest, features_df: pd.DataFrame) -> HospitalPredictionResponse:
        # 1. Inference
        pred = self.model.predict(features_df)[0]
        # Prevent negative predictions, rounded to nearest whole patient
        predicted_patient_count = max(0, int(round(pred)))
        
        # 2. Resource Calculation
        req_doctors = int(math.ceil(predicted_patient_count / self.doctor_ratio))
        req_nurses = int(math.ceil(predicted_patient_count / self.nurse_ratio))
        req_specialists = int(math.ceil(predicted_patient_count / self.specialist_ratio))
        req_beds = int(math.ceil(predicted_patient_count / self.bed_ratio))
        req_opd_rooms = int(math.ceil(predicted_patient_count / self.opd_room_ratio))
        
        # 3. Anomaly Calculation (If actual_patient_count is provided)
        prediction_error = None
        anomaly_label = None
        severity = None
        
        if req.actual_patient_count is not None:
            prediction_error = req.actual_patient_count - predicted_patient_count
            abs_err = abs(prediction_error)
            
            # Look up thresholds for department
            stats = self.dept_stats.get(req.department)
            if stats:
                threshold = stats['threshold']
                iqr = stats['IQR']
                
                if abs_err > threshold:
                    anomaly_label = 'PATIENT_SURGE' if req.actual_patient_count > predicted_patient_count else 'PATIENT_DROP'
                    excess = abs_err - threshold
                    if excess <= 1.0 * iqr:
                        severity = 'LOW'
                    elif excess <= 2.0 * iqr:
                        severity = 'MEDIUM'
                    elif excess <= 3.0 * iqr:
                        severity = 'HIGH'
                    else:
                        severity = 'CRITICAL'
                else:
                    anomaly_label = 'NORMAL'
                    severity = 'NORMAL'
        
        # 4. Calculate SHAP Explanation
        shap_explanation = shap_explainer.explain(features_df, predicted_patient_count)
        
        return HospitalPredictionResponse(
            department=req.department,
            date=req.date,
            predicted_patient_count=predicted_patient_count,
            actual_patient_count=req.actual_patient_count,
            prediction_error=prediction_error,
            anomaly_label=anomaly_label,
            severity=severity,
            required_doctors=req_doctors,
            required_nurses=req_nurses,
            required_specialists=req_specialists,
            required_beds=req_beds,
            required_opd_rooms=req_opd_rooms,
            shap_explanation=shap_explanation
        )

    def predict_future(self, department: str, forecast_date: str, features_df: pd.DataFrame) -> dict:
        # 1. Inference
        pred = self.model.predict(features_df)[0]
        predicted_patient_count = max(0, int(round(pred)))
        
        # 2. Resource Calculation
        req_doctors = int(math.ceil(predicted_patient_count / self.doctor_ratio))
        req_nurses = int(math.ceil(predicted_patient_count / self.nurse_ratio))
        req_specialists = int(math.ceil(predicted_patient_count / self.specialist_ratio))
        req_beds = int(math.ceil(predicted_patient_count / self.bed_ratio))
        req_opd_rooms = int(math.ceil(predicted_patient_count / self.opd_room_ratio))
        
        # 3. Calculate SHAP Explanation
        shap_explanation = shap_explainer.explain(features_df, predicted_patient_count)
        
        return {
            "department": department,
            "forecast_date": forecast_date,
            "predicted_patient_count": predicted_patient_count,
            "forecast_status": "NORMAL",
            "anomaly_label": "NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED",
            "severity": "NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED",
            "required_doctors": req_doctors,
            "required_nurses": req_nurses,
            "required_specialists": req_specialists,
            "required_beds": req_beds,
            "required_opd_rooms": req_opd_rooms,
            "forecast_type": "FUTURE",
            "shap_explanation": shap_explanation
        }


# Singleton instance
xgboost_predictor = XGBoostPredictor()
