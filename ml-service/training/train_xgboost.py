import pandas as pd
import numpy as np
import xgboost as xgb
import json
import os
import time
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

# Resource features that represent operational responses to demand, NOT drivers of demand.
# These must be excluded to prevent future leakage.
LEAKAGE_RESOURCE_COLUMNS = [
    'doctors_available',
    'nurses_available',
    'specialists_available',
    'beds_available',
    'opd_rooms_available'
]

def safe_mape(y_true, y_pred):
    y_true, y_pred = np.array(y_true), np.array(y_pred)
    mask = y_true != 0
    if not np.any(mask):
        return 0.0
    return np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100

def train_xgboost():
    print("Starting XGBoost Training Pipeline (No Resource Leakage)...")
    
    # Paths
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    train_path = os.path.join(project_root, 'ml-service', 'processed', 'train.csv')
    val_path = os.path.join(project_root, 'ml-service', 'processed', 'validation.csv')
    test_path = os.path.join(project_root, 'ml-service', 'processed', 'test.csv')
    
    models_dir = os.path.join(project_root, 'ml-service', 'models')
    preds_dir = os.path.join(project_root, 'ml-service', 'predictions')
    eval_dir = os.path.join(project_root, 'ml-service', 'evaluation')
    
    for d in [models_dir, preds_dir, eval_dir]:
        os.makedirs(d, exist_ok=True)
        
    model_output_path = os.path.join(models_dir, 'xgboost_outpatient_model.json')
    features_output_path = os.path.join(models_dir, 'xgboost_features.json')
    
    # 1. Load Data
    print(f"Loading training data from {train_path}...")
    train_df = pd.read_csv(train_path)
    print(f"Loading validation data from {val_path}...")
    val_df = pd.read_csv(val_path)
    print(f"Loading test data from {test_path}...")
    test_df = pd.read_csv(test_path)
    
    target_col = 'patient_count'
    exclude_cols = ['date', 'department', target_col] + LEAKAGE_RESOURCE_COLUMNS
    
    feature_cols = [col for col in train_df.columns if col not in exclude_cols]
    
    X_train = train_df[feature_cols]
    y_train = train_df[target_col]
    
    X_val = val_df[feature_cols]
    y_val = val_df[target_col]

    X_test = test_df[feature_cols]
    y_test = test_df[target_col]
    
    print("\n--- Training Setup Summary ---")
    print(f"Training rows (<= 2023)    : {len(X_train)}")
    print(f"Validation rows (2024)     : {len(X_val)}")
    print(f"Testing rows (2025)        : {len(X_test)}")
    print(f"Number of clean features   : {len(feature_cols)}")
    print(f"Excluded leakage columns   : {LEAKAGE_RESOURCE_COLUMNS}")
    print(f"Target column              : {target_col}")
    print("------------------------------\n")
    
    # 2. Configure XGBoost
    xgb_config = {
        'objective': 'reg:squarederror',
        'n_estimators': 1000,
        'learning_rate': 0.05,
        'max_depth': 6,
        'subsample': 0.8,
        'colsample_bytree': 0.8,
        'early_stopping_rounds': 50,
        'random_state': 42,
        'n_jobs': -1
    }
    
    model = xgb.XGBRegressor(**xgb_config)
    
    # 3. Train Model
    print("Training XGBoost model...")
    start_time = time.time()
    
    model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        verbose=50
    )
    
    training_time = time.time() - start_time
    print(f"\nTraining completed in {training_time:.2f} seconds.")
    
    # 4. Evaluation on strictly unseen chronological test set (2025)
    test_preds = model.predict(X_test)
    test_mae = mean_absolute_error(y_test, test_preds)
    test_rmse = root_mean_squared_error(y_test, test_preds)
    test_mape = safe_mape(y_test, test_preds)
    test_r2 = r2_score(y_test, test_preds)
    
    print("\n==========================================")
    print("      NEW MODEL TEST EVALUATION METRICS   ")
    print("      (Chronological Split - No Leakage)  ")
    print("==========================================")
    print(f"  Test MAE  : {test_mae:.2f} patients")
    print(f"  Test RMSE : {test_rmse:.2f} patients")
    print(f"  Test MAPE : {test_mape:.2f}%")
    print(f"  Test R2   : {test_r2:.4f}")
    print("==========================================\n")
    
    # Save the model
    model.save_model(model_output_path)
    print(f"Model successfully saved to: {model_output_path}")
    
    # Save feature names
    with open(features_output_path, 'w') as f:
        json.dump(feature_cols, f, indent=2)
    print(f"Feature names successfully saved to: {features_output_path}")
    
    return model, feature_cols, {
        "MAE": test_mae,
        "RMSE": test_rmse,
        "MAPE": test_mape,
        "R2": test_r2
    }

if __name__ == "__main__":
    train_xgboost()
