import pandas as pd
import numpy as np
import os
import json
from .schemas import HospitalPredictionRequest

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

    def prepare_features(self, req: HospitalPredictionRequest) -> pd.DataFrame:
        req_date = pd.to_datetime(req.date)
        
        # Base features from request
        row_data = {
            'date': req_date,
            'department': req.department,
            'doctors_available': req.doctors_available,
            'nurses_available': req.nurses_available,
            'specialists_available': req.specialists_available,
            'beds_available': req.beds_available,
            'opd_rooms_available': req.opd_rooms_available,
            'temperature_c': req.temperature_c,
            'humidity': req.humidity,
            'rainfall_mm': req.rainfall_mm,
            'aqi': req.aqi,
            'pm25': req.pm25,
            'pm10': req.pm10,
            'holiday': req.holiday,
            'weekday': req.weekday,
            'month': req.month,
            'year': req.year
        }
        
        # Create a tiny dataframe containing the historical past 30 days + the new request row
        dept_history = self.df_history[(self.df_history['department'] == req.department) & (self.df_history['date'] < req_date)].copy()
        
        # Keep only the last 30 days to optimize calculation
        dept_history = dept_history.tail(30)
        
        # Append the new row for calculating lag/rolling
        new_row_df = pd.DataFrame([row_data])
        # We also need a dummy patient_count in the new row so rolling doesn't fail, 
        # though rolling stats are shifted, meaning they don't look at the current day's patient_count.
        new_row_df['patient_count'] = 0 
        
        df = pd.concat([dept_history, new_row_df], ignore_index=True)
        
        # Calculate Time Features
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
            df['department_encoded'] = self.departments.index(req.department)
        except ValueError:
            # Fallback if unknown department, though ideally handled by validation
            df['department_encoded'] = 0 
        
        # Calculate Lag Features
        for lag in [1, 7, 14, 30]:
            df[f'patient_count_lag_{lag}'] = df['patient_count'].shift(lag)
            
        # Calculate Rolling Features (shifted by 1)
        shifted_target = df['patient_count'].shift(1)
        for window in [7, 14, 30]:
            df[f'patient_count_rolling_mean_{window}'] = shifted_target.rolling(window=window, min_periods=1).mean()
            df[f'patient_count_rolling_std_{window}'] = shifted_target.rolling(window=window, min_periods=2).std()
            # If rolling std is NaN (e.g. window < 2 available), fill with 0
            df[f'patient_count_rolling_std_{window}'] = df[f'patient_count_rolling_std_{window}'].fillna(0.0)
            
        # We only want the very last row which represents the prediction request
        final_row = df.iloc[[-1]]
        
        # Reorder to match exact XGBoost expected features
        # If any feature is missing (e.g., lag_30 if history is < 30 days), Pandas will leave it as NaN
        # Fill missing lags with median or 0 to prevent XGBoost failure (though XGBoost handles NaN, better to be safe)
        final_features = final_row[self.feature_columns].fillna(0.0)
        
        return final_features

    def prepare_future_features(
        self,
        department: str,
        forecast_date: str,
        custom_history_df: pd.DataFrame = None,
        target_date_inputs: dict = None
    ) -> pd.DataFrame:
        req_date = pd.to_datetime(forecast_date)
        
        if target_date_inputs is None:
            target_date_inputs = {}
            
        required_raw_cols = [
            'doctors_available', 'nurses_available', 'specialists_available',
            'beds_available', 'opd_rooms_available', 'temperature_c',
            'humidity', 'rainfall_mm', 'aqi', 'pm25', 'pm10'
        ]

        # 1. Load history first so we can fall back to latest record for missing inputs
        if custom_history_df is not None and not custom_history_df.empty:
            df_hist = custom_history_df.copy()
            df_hist['date'] = pd.to_datetime(df_hist['date'])
            dept_history = df_hist[(df_hist['department'] == department) & (df_hist['date'] < req_date)].copy()
        else:
            dept_history = self.df_history[(self.df_history['department'] == department) & (self.df_history['date'] < req_date)].copy()
            
        dept_history = dept_history.sort_values('date').reset_index(drop=True)
        
        if dept_history.empty:
            raise ValueError(f"Insufficient historical data to generate this forecast for department {department} prior to {forecast_date}.")

        # 2. Fill any missing inputs from the latest historical record
        latest = dept_history.iloc[-1]
        for col in required_raw_cols:
            if col not in target_date_inputs or target_date_inputs[col] is None:
                target_date_inputs[col] = float(latest[col]) if col in latest and pd.notna(latest[col]) else 0.0
            
        # 3. Non-negative checks for resources
        resource_cols = ['doctors_available', 'nurses_available', 'specialists_available', 'beds_available', 'opd_rooms_available']
        for col in resource_cols:
            val = float(target_date_inputs[col])
            if val < 0:
                raise ValueError(f"Invalid negative resource value for {col}: {val}")

            
        # Target day calendar info
        weekday = req_date.weekday()
        month = req_date.month
        year = req_date.year
        holiday = int(target_date_inputs.get('holiday', 0))
        
        row_data = {
            'date': req_date,
            'department': department,
            'doctors_available': float(target_date_inputs['doctors_available']),
            'nurses_available': float(target_date_inputs['nurses_available']),
            'specialists_available': float(target_date_inputs['specialists_available']),
            'beds_available': float(target_date_inputs['beds_available']),
            'opd_rooms_available': float(target_date_inputs['opd_rooms_available']),
            'temperature_c': float(target_date_inputs['temperature_c']),
            'humidity': float(target_date_inputs['humidity']),
            'rainfall_mm': float(target_date_inputs['rainfall_mm']),
            'aqi': float(target_date_inputs['aqi']),
            'pm25': float(target_date_inputs['pm25']),
            'pm10': float(target_date_inputs['pm10']),
            'holiday': holiday,
            'weekday': weekday,
            'month': month,
            'year': year
        }
        
        # Keep last 30 historical days to calculate lags & rolling features
        dept_history_tail = dept_history.tail(30).copy()
        
        new_row_df = pd.DataFrame([row_data])
        # Dummy patient count for target day (never used due to shift(1))
        new_row_df['patient_count'] = 0
        
        df = pd.concat([dept_history_tail, new_row_df], ignore_index=True)
        
        # Calculate Time Features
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
            
        # Calculate Lag Features (shift by 1)
        for lag in [1, 7, 14, 30]:
            df[f'patient_count_lag_{lag}'] = df['patient_count'].shift(lag)
            
        # Calculate Rolling Features (shifted by 1)
        shifted_target = df['patient_count'].shift(1)
        for window in [7, 14, 30]:
            df[f'patient_count_rolling_mean_{window}'] = shifted_target.rolling(window=window, min_periods=1).mean()
            df[f'patient_count_rolling_std_{window}'] = shifted_target.rolling(window=window, min_periods=2).std()
            df[f'patient_count_rolling_std_{window}'] = df[f'patient_count_rolling_std_{window}'].fillna(0.0)
            
        final_row = df.iloc[[-1]]
        
        # Strict feature verification
        missing_feats = [col for col in self.feature_columns if col not in final_row.columns]
        if missing_feats:
            raise ValueError(f"Feature verification failed. Missing features: {missing_feats}")
            
        final_features = final_row[self.feature_columns].fillna(0.0)
        if len(final_features.columns) != len(self.feature_columns):
            raise ValueError(f"Feature count mismatch. Expected {len(self.feature_columns)}, got {len(final_features.columns)}")
            
        return final_features

# Singleton instance
feature_preparator = FeaturePreparator()
feature_preparator = FeaturePreparator()
