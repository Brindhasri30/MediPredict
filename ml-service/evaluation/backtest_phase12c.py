import pandas as pd
import numpy as np
import os
import json
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

from inference.xgboost_predictor import xgboost_predictor

def safe_mape(y_true, y_pred):
    y_true, y_pred = np.array(y_true), np.array(y_pred)
    mask = y_true != 0
    if not np.any(mask):
        return 0.0
    return float(np.mean(np.abs((y_true[mask] - y_pred[mask]) / np.maximum(y_true[mask], 1))) * 100)

def run_phase12c_backtest():
    print("Starting Fast Phase 12C Operational-Aware Future Forecast Backtest...")
    
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    fe_path = os.path.join(project_root, 'ml-service', 'processed', 'feature_engineered_dataset.csv')
    features_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_features.json')

    with open(features_path, 'r') as f:
        feature_cols = json.load(f)

    df = pd.read_csv(fe_path)
    df['date'] = pd.to_datetime(df['date'])
    
    test_df = df[df['date'].dt.year == 2025].sort_values(['date', 'department']).reset_index(drop=True)
    print(f"Loaded {len(test_df)} test records for 2025 backtest.")
    
    X_test = test_df[feature_cols].astype(float)
    y_true = test_df['patient_count'].values
    
    preds_raw = xgboost_predictor.model.predict(X_test)
    preds = np.maximum(0, np.round(preds_raw)).astype(int)
    
    mae = float(mean_absolute_error(y_true, preds))
    rmse = float(root_mean_squared_error(y_true, preds))
    r2 = float(r2_score(y_true, preds))
    mape = safe_mape(y_true, preds)
    
    metrics = {
        "MAE": mae,
        "RMSE": rmse,
        "R2": r2,
        "MAPE": mape,
        "records": len(y_true)
    }
    
    print("\n========== PHASE 12C BACKTEST RESULTS ==========")
    print(f"Total Records Tested : {len(y_true)}")
    print(f"Backtest MAE         : {mae:.4f}")
    print(f"Backtest RMSE        : {rmse:.4f}")
    print(f"Backtest MAPE        : {mape:.4f}%")
    print(f"Backtest R2          : {r2:.4f}")
    print("=================================================\n")
    
    out_path = os.path.join(project_root, 'ml-service', 'evaluation', 'phase12c_backtest_metrics.json')
    with open(out_path, 'w') as f:
        json.dump(metrics, f, indent=4)
        
    return metrics

if __name__ == "__main__":
    run_phase12c_backtest()
