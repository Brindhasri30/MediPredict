import pandas as pd
import numpy as np
import lightgbm as lgb
import joblib
import json
import os
import time
import matplotlib.pyplot as plt
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

def safe_mape(y_true, y_pred):
    y_true, y_pred = np.array(y_true), np.array(y_pred)
    mask = y_true != 0
    if not np.any(mask):
        return 0.0
    return np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100

def run_lightgbm_pipeline():
    print("Starting LightGBM Pipeline for Phase 4...")
    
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
        
    model_output_path = os.path.join(models_dir, 'lightgbm_outpatient_model.txt')
    features_output_path = os.path.join(models_dir, 'lightgbm_features.json')
    preds_output_path = os.path.join(preds_dir, 'lightgbm_test_predictions.csv')
    metrics_output_path = os.path.join(eval_dir, 'lightgbm_metrics.json')
    
    # 1. Load Data
    train_df = pd.read_csv(train_path)
    val_df = pd.read_csv(val_path)
    test_df = pd.read_csv(test_path)
    
    target_col = 'patient_count'
    exclude_cols = ['date', 'department', target_col]
    feature_cols = [col for col in train_df.columns if col not in exclude_cols]
    
    X_train, y_train = train_df[feature_cols], train_df[target_col]
    X_val, y_val = val_df[feature_cols], val_df[target_col]
    X_test, y_test = test_df[feature_cols], test_df[target_col]
    
    # 2. Configure LightGBM
    lgb_config = {
        'objective': 'regression',
        'learning_rate': 0.05,
        'n_estimators': 1000,
        'num_leaves': 31,
        'subsample': 0.8,
        'colsample_bytree': 0.8,
        'random_state': 42,
        'n_jobs': -1
    }
    
    model = lgb.LGBMRegressor(**lgb_config)
    
    # 3. Train Model
    model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        eval_metric='rmse',
        callbacks=[lgb.early_stopping(stopping_rounds=50, verbose=False)]
    )
    
    # 4. Save Model & Features
    model.booster_.save_model(model_output_path)
    with open(features_output_path, 'w') as f:
        json.dump(feature_cols, f)
        
    # 5. Evaluate Model
    def evaluate(X, y_true):
        y_pred = model.predict(X)
        metrics = {
            'MAE': float(mean_absolute_error(y_true, y_pred)),
            'RMSE': float(root_mean_squared_error(y_true, y_pred)),
            'R2': float(r2_score(y_true, y_pred)),
            'MAPE': float(safe_mape(y_true, y_pred))
        }
        return y_pred, metrics
        
    y_pred_train, train_metrics = evaluate(X_train, y_train)
    y_pred_val, val_metrics = evaluate(X_val, y_val)
    y_pred_test, test_metrics = evaluate(X_test, y_test)
    
    # 6. Save Predictions
    test_preds_df = pd.DataFrame({
        'date': test_df['date'],
        'department': test_df['department'],
        'actual_patient_count': y_test,
        'predicted_patient_count': np.round(y_pred_test).astype(int)
    })
    
    test_preds_df['prediction_error'] = test_preds_df['predicted_patient_count'] - test_preds_df['actual_patient_count']
    test_preds_df['absolute_error'] = np.abs(test_preds_df['prediction_error'])
    test_preds_df['percentage_error'] = np.where(
        test_preds_df['actual_patient_count'] == 0, 
        0, 
        (test_preds_df['absolute_error'] / np.maximum(test_preds_df['actual_patient_count'], 1)) * 100
    )
    
    test_preds_df.to_csv(preds_output_path, index=False)
    
    # 7. Save Metrics
    all_metrics = {
        'train': train_metrics,
        'validation': val_metrics,
        'test': test_metrics
    }
    with open(metrics_output_path, 'w') as f:
        json.dump(all_metrics, f, indent=4)
        
    # 8. Visualizations
    # Actual vs Predicted
    plt.figure(figsize=(10, 6))
    plt.scatter(y_test, y_pred_test, alpha=0.5, color='orange')
    max_val = max(np.max(y_test), np.max(y_pred_test))
    min_val = min(np.min(y_test), np.min(y_pred_test))
    plt.plot([min_val, max_val], [min_val, max_val], 'r--', lw=2)
    plt.title('LightGBM: Actual vs Predicted Patient Count (Test Set)')
    plt.xlabel('Actual Patient Count')
    plt.ylabel('Predicted Patient Count')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'lightgbm_actual_vs_predicted.png'), dpi=300)
    plt.close()
    
    # Residuals
    residuals = y_test - y_pred_test
    plt.figure(figsize=(10, 6))
    plt.scatter(y_pred_test, residuals, alpha=0.5, color='green')
    plt.axhline(y=0, color='r', linestyle='--')
    plt.title('LightGBM: Residuals vs Predicted')
    plt.xlabel('Predicted Patient Count')
    plt.ylabel('Residuals (Actual - Predicted)')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'lightgbm_residuals.png'), dpi=300)
    plt.close()
    
    # Feature Importance (Top 15)
    plt.figure(figsize=(12, 8))
    # LightGBM feature importances
    importances = model.feature_importances_
    indices = np.argsort(importances)[::-1][:15]
    top_features = [feature_cols[i] for i in indices]
    top_importances = importances[indices]
    
    plt.barh(range(len(top_features)), top_importances, color='darkorange')
    plt.yticks(range(len(top_features)), top_features)
    plt.gca().invert_yaxis()
    plt.title('LightGBM: Top 15 Feature Importances')
    plt.xlabel('Relative Importance')
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'lightgbm_feature_importance.png'), dpi=300)
    plt.close()
    
    # 9. Print Output Report
    print("\n========== LIGHTGBM EVALUATION ==========\n")
    def print_metrics(name, m):
        print(f"{name.upper()}")
        print(f"MAE: {m['MAE']:.4f}")
        print(f"RMSE: {m['RMSE']:.4f}")
        print(f"R²: {m['R2']:.4f}")
        print(f"MAPE: {m['MAPE']:.4f}%\n")
        
    print_metrics("train", train_metrics)
    print_metrics("validation", val_metrics)
    print_metrics("test", test_metrics)
    print("==========================================")
    
    # 10. Data Leakage Check
    print("\nPerforming Data Leakage Check...")
    
    # Check 1: Temporal Overlap
    train_dates = set(train_df['date'])
    val_dates = set(val_df['date'])
    test_dates = set(test_df['date'])
    
    overlap = len(train_dates & val_dates) + len(train_dates & test_dates) + len(val_dates & test_dates)
    leak_date = overlap > 0
    
    # Check 2: Max Train Date < Min Val Date etc.
    chrono_check = (max(train_dates) < min(val_dates)) and (max(val_dates) < min(test_dates))
    
    # Check 3: Check if patient_count_lag variables contain strictly lagged info
    # We implicitly trust the previous phase, but visually we can just check there is no future lag
    # This assumes features ending in _lag_X or similar don't pull future values
    
    if (not leak_date) and chrono_check:
        print("PASS: No overlapping dates found and chronological order is strictly maintained.")
    else:
        print("FAIL: Data leakage detected in chronological splits.")

if __name__ == "__main__":
    run_lightgbm_pipeline()
