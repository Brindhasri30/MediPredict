import pandas as pd
import xgboost as xgb
import joblib
import json
import os
import time

def train_xgboost():
    print("Starting XGBoost Training Pipeline for Phase 3...")
    
    # Paths
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    train_path = os.path.join(project_root, 'ml-service', 'processed', 'train.csv')
    val_path = os.path.join(project_root, 'ml-service', 'processed', 'validation.csv')
    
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
    
    target_col = 'patient_count'
    exclude_cols = ['date', 'department', target_col]
    
    feature_cols = [col for col in train_df.columns if col not in exclude_cols]
    
    X_train = train_df[feature_cols]
    y_train = train_df[target_col]
    
    X_val = val_df[feature_cols]
    y_val = val_df[target_col]
    
    # Print requested logs before training
    print("\n--- Training Setup Summary ---")
    print(f"Number of training rows  : {len(X_train)}")
    print(f"Number of validation rows: {len(X_val)}")
    print(f"Number of features       : {len(feature_cols)}")
    print(f"Target column            : {target_col}")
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
    print("Training XGBoost model... This may take a moment.")
    start_time = time.time()
    
    # Passing eval_set to trigger early stopping. Verbose=50 prints progress every 50 rounds
    model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        verbose=50
    )
    
    training_time = time.time() - start_time
    print(f"\nTraining completed in {training_time:.2f} seconds.")
    
    # 4. Final Model Parameters & Saving
    best_iteration = model.best_iteration
    best_score = model.best_score
    
    print("\n--- Final Model Parameters ---")
    for key, val in xgb_config.items():
        print(f"{key}: {val}")
    print(f"Best Iteration: {best_iteration}")
    print(f"Best Validation RMSE: {best_score}")
    print("------------------------------")
    
    # Save the model using XGBoost's native JSON format
    model.save_model(model_output_path)
    print(f"\nModel successfully saved to: {model_output_path}")
    
    # Save feature names separately for clarity
    with open(features_output_path, 'w') as f:
        json.dump(feature_cols, f)
    print(f"Feature names successfully saved to: {features_output_path}")

if __name__ == "__main__":
    train_xgboost()
