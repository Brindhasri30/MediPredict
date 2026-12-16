import pandas as pd
import numpy as np
import os
import json
import logging
from typing import Optional, Dict, Any
from .schemas import HospitalPredictionRequest

logger = logging.getLogger(__name__)

# Resource columns that MUST NOT be used in the demand forecasting model (prevent data leakage).
EXCLUDED_RESOURCE_COLUMNS = {
    'doctors_available',
    'nurses_available',
    'specialists_available',
    'beds_available',
    'opd_rooms_available'
}

class FeaturePreparator:
    def __init__(self):
        project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
        self.processed_path = os.path.join(project_root, 'ml-service', 'processed', 'processed_dataset.csv')
        self.features_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_features.json')
        
        # Load historical context
        if not os.path.exists(self.processed_path):
            raise FileNotFoundError(f"Processed dataset missing at {self.processed_path}")
        self.df_history = pd.read_csv(self.processed_path)
        self.df_history['date'] = pd.to_datetime(self.df_history['date'])
        self.df_history = self.df_history.sort_values(['department', 'date']).reset_index(drop=True)
        
        # Determine department encoding order (alphabetical)
        self.departments = sorted(self.df_history['department'].unique().tolist())
        
        # Load feature order
        with open(self.features_path, 'r') as f:
            self.feature_columns = json.load(f)

        # Sanity check: ensure no resource leakage in feature columns
        leakage = [col for col in self.feature_columns if col in EXCLUDED_RESOURCE_COLUMNS]
        if leakage:
            logger.warning(f"Warning: Leakage columns found in feature list: {leakage}. Removing them.")
            self.feature_columns = [col for col in self.feature_columns if col not in EXCLUDED_RESOURCE_COLUMNS]

    def build_feature_vector(
        self,
        department: str,
        date: str,
        temperature_c: Optional[float] = None,
        humidity: Optional[float] = None,
        rainfall_mm: Optional[float] = None,
        aqi: Optional[float] = None,
        pm25: Optional[float] = None,
        pm10: Optional[float] = None,
        holiday: Optional[int] = None,
        weekday: Optional[int] = None,
        month: Optional[int] = None,
        year: Optional[int] = None,
        custom_history_df: Optional[pd.DataFrame] = None,
        **kwargs  # Ignore operational resource inputs (e.g. beds, doctors) to prevent leakage
    ) -> pd.DataFrame:
        """
        THE SINGLE UNIFIED FUNCTION that builds the exact feature vector for both
        /api/predict and /api/predict/explain.
        Guarantees identical feature values, identical preprocessing, and identical model inputs.
        """
        req_date = pd.to_datetime(date)
        
        # 1. Historical data source
        if custom_history_df is not None and not custom_history_df.empty:
            df_source = custom_history_df.copy()
            df_source['date'] = pd.to_datetime(df_source['date'])
        else:
            df_source = self.df_history

        # Filter to department records strictly BEFORE target date (no future leakage)
        dept_history = df_source[
            (df_source['department'] == department) & 
            (df_source['date'] < req_date)
        ].copy()
        dept_history = dept_history.sort_values('date').reset_index(drop=True)

        # Fallback context: check if exact date exists in df_source (e.g. historical evaluation)
        exact_record = df_source[
            (df_source['department'] == department) & 
            (df_source['date'] == req_date)
        ]
        
        latest_record = exact_record.iloc[0] if not exact_record.empty else (
            dept_history.iloc[-1] if not dept_history.empty else None
        )

        # 2. Resolve environmental / weather features
        def get_val(val, col_name, default_val):
            if val is not None and not pd.isna(val):
                return float(val)
            if latest_record is not None and col_name in latest_record and pd.notna(latest_record[col_name]):
                return float(latest_record[col_name])
            return float(default_val)

        final_temp = get_val(temperature_c, 'temperature_c', 28.0)
        final_hum = get_val(humidity, 'humidity', 70.0)
        final_rain = get_val(rainfall_mm, 'rainfall_mm', 0.0)
        final_aqi = get_val(aqi, 'aqi', 60.0)
        final_pm25 = get_val(pm25, 'pm25', 25.0)
        final_pm10 = get_val(pm10, 'pm10', 50.0)
        
        final_holiday = int(holiday if holiday is not None else (
            latest_record['holiday'] if latest_record is not None and 'holiday' in latest_record and pd.notna(latest_record['holiday']) else 0
        ))
        final_weekday = int(weekday if weekday is not None else req_date.weekday())
        final_month = int(month if month is not None else req_date.month)
        final_year = int(year if year is not None else req_date.year)

        # 3. Create target day row data (EXCLUDING all resource features)
        target_row = {
            'date': req_date,
            'department': department,
            'temperature_c': final_temp,
            'humidity': final_hum,
            'rainfall_mm': final_rain,
            'aqi': final_aqi,
            'pm25': final_pm25,
            'pm10': final_pm10,
            'holiday': final_holiday,
            'weekday': final_weekday,
            'month': final_month,
            'year': final_year,
            'patient_count': 0.0  # Dummy target; shifted away during lag/rolling computation
        }

        # 4. Concatenate historical context (last 30 days) + target row
        dept_history_tail = dept_history.tail(30).copy()
        target_df = pd.DataFrame([target_row])
        df = pd.concat([dept_history_tail, target_df], ignore_index=True)

        # 5. Compute Calendar / Time features
        df['day_of_month'] = df['date'].dt.day
        df['day_of_year'] = df['date'].dt.dayofyear
        df['week_of_year'] = df['date'].dt.isocalendar().week.astype(int)
        df['quarter'] = df['date'].dt.quarter

        days_in_year = 365.25
        df['sin_day_of_year'] = np.sin(2 * np.pi * df['day_of_year'] / days_in_year)
        df['cos_day_of_year'] = np.cos(2 * np.pi * df['day_of_year'] / days_in_year)

        days_in_week = 7.0
        df['sin_weekday'] = np.sin(2 * np.pi * df['weekday'] / days_in_week)
        df['cos_weekday'] = np.cos(2 * np.pi * df['weekday'] / days_in_week)

        # Department encoding
        try:
            df['department_encoded'] = self.departments.index(department)
        except ValueError:
            df['department_encoded'] = 0

        # 6. Autoregressive Lag Features
        for lag in [1, 7, 14, 30]:
            df[f'patient_count_lag_{lag}'] = df['patient_count'].shift(lag)

        # 7. Rolling Features (Shifted by 1 so target day is not included)
        shifted_target = df['patient_count'].shift(1)
        for window in [7, 14, 30]:
            df[f'patient_count_rolling_mean_{window}'] = shifted_target.rolling(window=window, min_periods=1).mean()
            df[f'patient_count_rolling_std_{window}'] = shifted_target.rolling(window=window, min_periods=2).std().fillna(0.0)

        # 8. Slices the exact target row with clean features
        final_row = df.iloc[[-1]]
        
        # Verify all expected columns exist
        missing = [col for col in self.feature_columns if col not in final_row.columns]
        if missing:
            raise ValueError(f"Feature vector generation error: missing columns {missing}")

        final_features = final_row[self.feature_columns].fillna(0.0)
        return final_features

    def prepare_features(self, req: HospitalPredictionRequest) -> pd.DataFrame:
        """Compatibility wrapper for HospitalPredictionRequest -> calls build_feature_vector"""
        return self.build_feature_vector(
            department=req.department,
            date=req.date,
            temperature_c=req.temperature_c,
            humidity=req.humidity,
            rainfall_mm=req.rainfall_mm,
            aqi=req.aqi,
            pm25=req.pm25,
            pm10=req.pm10,
            holiday=req.holiday,
            weekday=req.weekday,
            month=req.month,
            year=req.year
        )

    def prepare_future_features(
        self,
        department: str,
        forecast_date: str,
        custom_history_df: Optional[pd.DataFrame] = None,
        target_date_inputs: Optional[Dict[str, Any]] = None
    ) -> pd.DataFrame:
        """Compatibility wrapper for future forecasting -> calls build_feature_vector"""
        inputs = target_date_inputs or {}
        return self.build_feature_vector(
            department=department,
            date=forecast_date,
            temperature_c=inputs.get('temperature_c'),
            humidity=inputs.get('humidity'),
            rainfall_mm=inputs.get('rainfall_mm'),
            aqi=inputs.get('aqi'),
            pm25=inputs.get('pm25'),
            pm10=inputs.get('pm10'),
            holiday=inputs.get('holiday'),
            custom_history_df=custom_history_df
        )

# Singleton instance
feature_preparator = FeaturePreparator()
