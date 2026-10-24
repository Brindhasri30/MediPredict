import os
import json
import pandas as pd
import numpy as np


class DataService:
    def __init__ (self):
        # Base directory of ml-service
        self.base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        self.preds_dir = os.path.join(self.base_dir, 'predictions')
        self.eval_dir = os.path.join(self.base_dir, 'evaluation')

    def _read_csv(self, filename: str) -> pd.DataFrame:
        path = os.path.join(self.preds_dir, filename)
        if not os.path.exists(path):
            raise FileNotFoundError(f"Required ML prediction data file not found: {filename}")
        df = pd.read_csv(path)
        return df.replace({np.nan: None})

    def _read_json(self, filename: str) -> dict:
        path = os.path.join(self.eval_dir, filename)
        if not os.path.exists(path):
            raise FileNotFoundError(f"Required ML evaluation summary file not found: {filename}")
        with open(path, 'r') as f:
            return json.load(f)

    def get_forecasts(self, department: str = None, date: str = None) -> list[dict]:
        df = self._read_csv('xgboost_test_predictions.csv')
        if department:
            df = df[df['department'].str.lower() == department.strip().lower()]
        if date:
            df = df[df['date'] == date.strip()]
        return df.to_dict(orient='records')

    def get_anomalies(self, department: str = None, anomaly_label: str = None, severity: str = None) -> list[dict]:
        df = self._read_csv('anomaly_detection_results.csv')
        if department:
            df = df[df['department'].str.lower() == department.strip().lower()]
        if anomaly_label:
            df = df[df['anomaly_label'].str.upper() == anomaly_label.strip().upper()]
        if severity:
            df = df[df['severity'].str.upper() == severity.strip().upper()]
        return df.to_dict(orient='records')

    def get_resources(self, department: str = None, date: str = None) -> list[dict]:
        df = self._read_csv('resource_requirements.csv')
        if department:
            df = df[df['department'].str.lower() == department.strip().lower()]
        if date:
            df = df[df['date'] == date.strip()]
        return df.to_dict(orient='records')

    def get_resource_priorities(self, department: str = None, priority_level: str = None) -> list[dict]:
        df = self._read_csv('resource_priority.csv')
        if department:
            df = df[df['department'].str.lower() == department.strip().lower()]
        if priority_level:
            df = df[df['priority_level'].str.upper() == priority_level.strip().upper()]
        return df.to_dict(orient='records')

    def get_dashboard_summary(self) -> dict:
        forecasting = self._read_json('model_selection_report.json')
        anomalies = self._read_json('anomaly_summary.json')
        resources = self._read_json('resource_summary.json')
        optimization = self._read_json('resource_optimization_summary.json')

        return {
            "forecasting": forecasting,
            "anomalies": anomalies,
            "resources": resources,
            "optimization": optimization
        }

    def get_departments(self) -> list[str]:
        df = self._read_csv('xgboost_test_predictions.csv')
        departments = sorted(df['department'].unique().tolist())
        return departments


data_service = DataService()
