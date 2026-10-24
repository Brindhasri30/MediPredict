import pandas as pd
import os

def split_dataset(input_path, train_path, val_path, test_path):
    print("Starting Chronological Data Split...")
    
    # 1. Load the dataset
    df = pd.read_csv(input_path)
    df['date'] = pd.to_datetime(df['date'])
    
    # Sort strictly by date to enforce chronological order, no random shuffle
    df = df.sort_values(by=['date', 'department']).reset_index(drop=True)
    
    # 2. Chronological Splitting
    # 2021–2023 → training
    # 2024 → validation
    # 2025 → testing
    train_df = df[df['date'].dt.year <= 2023].copy()
    val_df = df[df['date'].dt.year == 2024].copy()
    test_df = df[df['date'].dt.year == 2025].copy()
    
    # 3. Validations
    print("\n--- Verifying Split Constraints ---")
    
    # Constraint 1 & 2: Date order
    train_max_date = train_df['date'].max()
    val_min_date = val_df['date'].min()
    val_max_date = val_df['date'].max()
    test_min_date = test_df['date'].min()
    
    assert train_max_date < val_min_date, f"Error: Training max date {train_max_date} is >= Validation min date {val_min_date}"
    assert val_max_date < test_min_date, f"Error: Validation max date {val_max_date} is >= Testing min date {test_min_date}"
    print("[OK] No training date is later than a validation date.")
    print("[OK] No validation date is later than a test date.")
    
    # Constraint 3: No overlap
    train_dates = set(train_df['date'].unique())
    val_dates = set(val_df['date'].unique())
    test_dates = set(test_df['date'].unique())
    
    assert len(train_dates.intersection(val_dates)) == 0, "Error: Overlap between train and val dates"
    assert len(train_dates.intersection(test_dates)) == 0, "Error: Overlap between train and test dates"
    assert len(val_dates.intersection(test_dates)) == 0, "Error: Overlap between val and test dates"
    print("[OK] There is no overlapping date between the three sets.")
    
    # Constraint 4: Each department is represented
    dept_counts = {
        'Train': train_df['department'].nunique(),
        'Validation': val_df['department'].nunique(),
        'Test': test_df['department'].nunique()
    }
    
    total_depts = df['department'].nunique()
    assert dept_counts['Train'] == total_depts, f"Missing departments in Training. Expected {total_depts}, got {dept_counts['Train']}"
    assert dept_counts['Validation'] == total_depts, f"Missing departments in Validation. Expected {total_depts}, got {dept_counts['Validation']}"
    assert dept_counts['Test'] == total_depts, f"Missing departments in Test. Expected {total_depts}, got {dept_counts['Test']}"
    print("[OK] Each department is represented in all datasets.")
    
    # Constraint 5: Target column exists
    target = 'patient_count'
    assert target in train_df.columns, "Target column missing in train"
    assert target in val_df.columns, "Target column missing in validation"
    assert target in test_df.columns, "Target column missing in test"
    print("[OK] Target column 'patient_count' exists in all files.")
    
    # 4. Save to CSV
    train_df.to_csv(train_path, index=False)
    val_df.to_csv(val_path, index=False)
    test_df.to_csv(test_path, index=False)
    
    # 5. Output Report
    print("\n--- Final Dataset Split Report ---")
    print(f"Training rows        : {len(train_df)}")
    print(f"Validation rows      : {len(val_df)}")
    print(f"Testing rows         : {len(test_df)}")
    print(f"Training date range  : {train_df['date'].min().date()} to {train_df['date'].max().date()}")
    print(f"Validation date range: {val_df['date'].min().date()} to {val_df['date'].max().date()}")
    print(f"Testing date range   : {test_df['date'].min().date()} to {test_df['date'].max().date()}")
    print(f"Number of departments: {total_depts}")
    print(f"Number of features   : {len(df.columns)}")
    print("----------------------------------\n")
    print("Files successfully saved!")

if __name__ == "__main__":
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    input_file = os.path.join(project_root, 'ml-service', 'processed', 'feature_engineered_dataset.csv')
    train_file = os.path.join(project_root, 'ml-service', 'processed', 'train.csv')
    val_file = os.path.join(project_root, 'ml-service', 'processed', 'validation.csv')
    test_file = os.path.join(project_root, 'ml-service', 'processed', 'test.csv')
    
    split_dataset(input_file, train_file, val_file, test_file)
