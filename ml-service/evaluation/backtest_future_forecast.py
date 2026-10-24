import pandas as pd
import numpy as np
import os
import json
import math
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from inference.feature_preparation import feature_preparator
from inference.xgboost_predictor import xgboost_predictor

def run_future_forecast_backtest():
    print("Starting Historical Backtesting for Future Patient Demand Forecasting...")
    
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    processed_path = os.path.join(project_root, 'ml-service', 'processed', 'processed_dataset.csv')
    
    df = pd.read_csv(processed_path)
    df['date'] = pd.to_datetime(df['date'])
    
    # We use test set (2025 records) for backtesting
    test_df = df[df['date'].dt.year == 2025].sort_values(['date', 'department']).reset_index(drop=True)
    
    print(f"Loaded {len(test_df)} test records across 2025 for backtesting.")
    
    actuals = []
    predictions = []
    
    for idx, row in test_df.iterrows():
        dept = row['department']
        forecast_date_str = row['date'].strftime('%Y-%m-%d')
        actual_val = row['patient_count']
        
        try:
            features_df = feature_preparator.prepare_future_features(
                department=dept,
                forecast_date=forecast_date_str,
                custom_history_df=df
            )
            res = xgboost_predictor.predict_future(
                department=dept,
                forecast_date=forecast_date_str,
                features_df=features_df
            )
            pred_val = res['predicted_patient_count']
            
            actuals.append(actual_val)
            predictions.append(pred_val)
        except Exception as e:
            print(f"Backtest error on {dept} at {forecast_date_str}: {e}")
            
    actuals = np.array(actuals)
    predictions = np.array(predictions)
    
    mae = float(mean_absolute_error(actuals, predictions))
    rmse = float(np.sqrt(mean_squared_error(actuals, predictions)))
    r2 = float(r2_score(actuals, predictions))
    mape = float(np.mean(np.abs((actuals - predictions) / np.maximum(actuals, 1))) * 100)
    
    metrics = {
        "MAE": mae,
        "RMSE": rmse,
        "R2": r2,
        "MAPE": mape,
        "records_tested": len(actuals)
    }
    
    print("\n========== BACKTEST RESULTS ==========")
    print(f"Total Records Tested : {len(actuals)}")
    print(f"Backtest MAE         : {mae:.4f}")
    print(f"Backtest RMSE        : {rmse:.4f}")
    print(f"Backtest MAPE        : {mape:.4f}%")
    print(f"Backtest R2          : {r2:.4f}")
    print("======================================\n")
    
    out_path = os.path.join(project_root, 'ml-service', 'evaluation', 'backtest_metrics.json')
    with open(out_path, 'w') as f:
        json.dump(metrics, f, indent=4)
        
    print(f"Saved backtest metrics to {out_path}")
    return metrics

if __name__ == "__main__":
    run_future_forecast_backtest()
