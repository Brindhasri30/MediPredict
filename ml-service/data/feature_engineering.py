import pandas as pd
import numpy as np
import os
from sklearn.preprocessing import LabelEncoder

def engineer_features(input_path, output_path):
    print("Starting Feature Engineering Pipeline...")
    
    # 1. Load the processed dataset
    df = pd.read_csv(input_path)
    df['date'] = pd.to_datetime(df['date'])
    df = df.sort_values(['department', 'date']).reset_index(drop=True)
    
    # Time features
    df['day_of_month'] = df['date'].dt.day
    df['day_of_year'] = df['date'].dt.dayofyear
    df['week_of_year'] = df['date'].dt.isocalendar().week.astype(int)
    df['quarter'] = df['date'].dt.quarter
    
    # Cyclical time features
    days_in_year = 365.25 # Handling leap years generally
    df['sin_day_of_year'] = np.sin(2 * np.pi * df['day_of_year'] / days_in_year)
    df['cos_day_of_year'] = np.cos(2 * np.pi * df['day_of_year'] / days_in_year)
    
    days_in_week = 7.0
    # weekday is already 0-6 in pandas
    df['sin_weekday'] = np.sin(2 * np.pi * df['weekday'] / days_in_week)
    df['cos_weekday'] = np.cos(2 * np.pi * df['weekday'] / days_in_week)
    
    # Department encoding for tree-based ML models (e.g., Label Encoding)
    # Keeping the original column
    le = LabelEncoder()
    df['department_encoded'] = le.fit_transform(df['department'])

    # Lag and Rolling features must be grouped by department
    # Lag features
    for lag in [1, 7, 14, 30]:
        df[f'patient_count_lag_{lag}'] = df.groupby('department')['patient_count'].shift(lag)
        
    # Rolling features (MUST NOT use current day's observation)
    # We shift by 1 first, so rolling looks strictly at previous days
    shifted_target = df.groupby('department')['patient_count'].shift(1)
    
    for window in [7, 14, 30]:
        df[f'patient_count_rolling_mean_{window}'] = shifted_target.groupby(df['department']).transform(
            lambda x: x.rolling(window=window, min_periods=1).mean()
        )
        df[f'patient_count_rolling_std_{window}'] = shifted_target.groupby(df['department']).transform(
            lambda x: x.rolling(window=window, min_periods=2).std()
        )

    
    # Sort back by date
    df = df.sort_values(['date', 'department']).reset_index(drop=True)
    
    # Ensure directory exists and save
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    
    # Generate Feature Engineering Summary
    print("\n--- Feature Engineering Summary ---")
    print(f"Number of rows         : {len(df)}")
    print(f"Number of columns      : {len(df.columns)}")
    print("\nFeature names          :")
    for col in df.columns:
        print(f"  - {col}")
        
    print(f"\nMissing values (total) : {df.isnull().sum().sum()}")
    print(f"Date range             : {df['date'].min().date()} to {df['date'].max().date()}")
    print(f"Department count       : {df['department'].nunique()}")
    print("-----------------------------------\n")
    print(f"Dataset successfully saved to: {output_path}")
    print("\nFirst 10 rows:")
    # Set display options to see more columns
    pd.set_option('display.max_columns', None)
    print(df.head(10))

if __name__ == "__main__":
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    input_file = os.path.join(project_root, 'ml-service', 'processed', 'processed_dataset.csv')
    output_file = os.path.join(project_root, 'ml-service', 'processed', 'feature_engineered_dataset.csv')
    
    engineer_features(input_file, output_file)
