import pandas as pd
import numpy as np
import os

def preprocess_data(input_path, output_path):
    print("Starting Data Preprocessing Pipeline...")
    
    # 1. Load the original CSV
    df = pd.read_csv(input_path)
    original_rows = len(df)
    
    # 4. Check missing values before processing
    missing_before = df.isnull().sum().sum()
    
    # 5. Check duplicate records
    duplicate_rows = df.duplicated().sum()
    if duplicate_rows > 0:
        df = df.drop_duplicates()
        
    # 9. Handle missing department values
    # Drop rows where department is entirely missing as we cannot interpolate it safely
    df = df.dropna(subset=['department'])
    
    # 10. Validate categorical department values
    df['department'] = df['department'].astype(str).str.strip().str.title()
    
    # 2. Convert date column to pandas datetime
    df['date'] = pd.to_datetime(df['date'])
    
    # 3. Sort the dataset by date and department
    df = df.sort_values(['date', 'department'])
    
    # 6 & 7. Check invalid numeric values and negative values
    resource_cols = [
        'patient_count', 'doctors_available', 'nurses_available', 
        'specialists_available', 'beds_available', 'opd_rooms_available'
    ]
    
    for col in resource_cols:
        # Convert to numeric, forcing errors to NaN
        df[col] = pd.to_numeric(df[col], errors='coerce')
        # Replace negative values with NaN so they can be interpolated
        df.loc[df[col] < 0, col] = np.nan
        
    # Weather/Environmental columns might also have NaNs
    weather_cols = ['temperature_c', 'humidity', 'rainfall_mm', 'aqi', 'pm25', 'pm10']
    for col in weather_cols:
        df[col] = pd.to_numeric(df[col], errors='coerce')
        
    # 8. Handle missing numeric values using appropriate methods
    # For time-series, forward fill then backward fill within each department is appropriate
    # instead of blinding replacing with zero.
    numeric_cols = resource_cols + weather_cols
    # Use ffill/bfill with groupby instead of the deprecated DataFrameGroupBy.bfill/ffill method
    # It's cleaner to use transform or apply but simple ffill/bfill is deprecated for groupby.
    # To be safe and compatible with modern pandas:
    df[numeric_cols] = df.groupby('department')[numeric_cols].ffill()
    df[numeric_cols] = df.groupby('department')[numeric_cols].bfill()
    
    # If any NaNs remain (e.g. whole department has NaNs), fill with global median
    df[numeric_cols] = df[numeric_cols].fillna(df[numeric_cols].median())
    
    # 11. Validate columns: holiday, weekday, month, year
    # Recalculate to ensure absolute validity and consistency with 'date'
    df['weekday'] = df['date'].dt.weekday
    df['month'] = df['date'].dt.month
    df['year'] = df['date'].dt.year
    df['holiday'] = pd.to_numeric(df['holiday'], errors='coerce').fillna(0).astype(int)
    # Ensure holiday is just 0 or 1
    df['holiday'] = df['holiday'].apply(lambda x: 1 if x > 0 else 0)
    
    # 12. Make sure patient_count remains an integer
    # (also applied to other resource columns which should logically be integers)
    for col in resource_cols:
        df[col] = df[col].round().astype(int)
        
    # 15. Save the cleaned dataset
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    
    # 13. Preserve original data meaning (accomplished via ffill/bfill & careful types)
    # 14. No train-test splitting performed here.
    
    # Generate Preprocessing Summary
    final_rows = len(df)
    departments = df['department'].unique()
    
    print("\n--- Preprocessing Summary ---")
    print(f"Original rows          : {original_rows}")
    print(f"Final rows             : {final_rows}")
    print(f"Missing values         : {missing_before}")
    print(f"Duplicate rows         : {duplicate_rows}")
    print(f"Date range             : {df['date'].min().date()} to {df['date'].max().date()}")
    print(f"Number of departments  : {len(departments)}")
    print(f"Department names       : {', '.join(departments)}")
    print(f"Minimum patient count  : {df['patient_count'].min()}")
    print(f"Maximum patient count  : {df['patient_count'].max()}")
    print(f"Mean patient count     : {df['patient_count'].mean():.2f}")
    print("-----------------------------\n")
    print(f"Dataset successfully saved to: {output_path}")

if __name__ == "__main__":
    # Define paths relative to the ml-service folder
    # We'll use absolute paths based on the project structure
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    input_file = os.path.join(project_root, 'dataset', 'MediPredict_hospital_outpatient_dataset.csv')
    output_file = os.path.join(project_root, 'ml-service', 'processed', 'processed_dataset.csv')
    
    preprocess_data(input_file, output_file)
