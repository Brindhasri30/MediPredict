import pandas as pd
import numpy as np
import os
import json
import matplotlib.pyplot as plt
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

from inference.xgboost_predictor import xgboost_predictor
from inference.feature_preparation import feature_preparator

def safe_mape(y_true, y_pred):
    y_true, y_pred = np.array(y_true), np.array(y_pred)
    mask = y_true != 0
    if not np.any(mask):
        return 0.0
    return float(np.mean(np.abs((y_true[mask] - y_pred[mask]) / np.maximum(y_true[mask], 1))) * 100)

def run_investigation():
    print("\n==================================================")
    print("      MEDI PREDICT PHASE 12B INVESTIGATION        ")
    print("==================================================\n")
    
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    eval_dir = os.path.join(project_root, 'ml-service', 'evaluation')
    fe_dataset_path = os.path.join(project_root, 'ml-service', 'processed', 'feature_engineered_dataset.csv')
    processed_path = os.path.join(project_root, 'ml-service', 'processed', 'processed_dataset.csv')
    train_path = os.path.join(project_root, 'ml-service', 'processed', 'train.csv')
    val_path = os.path.join(project_root, 'ml-service', 'processed', 'validation.csv')
    test_path = os.path.join(project_root, 'ml-service', 'processed', 'test.csv')
    features_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_features.json')

    # Load feature names
    with open(features_path, 'r') as f:
        feature_cols = json.load(f)

    # 1. DATASET SPLIT VERIFICATION
    train_df = pd.read_csv(train_path)
    val_df = pd.read_csv(val_path)
    test_df = pd.read_csv(test_path)
    fe_df = pd.read_csv(fe_dataset_path)
    fe_df['date'] = pd.to_datetime(fe_df['date'])

    print("--- 1. DATASET SPLIT VERIFICATION ---")
    print(f"TRAIN      : {train_df['date'].min()} to {train_df['date'].max()} | Rows: {len(train_df)}")
    print(f"VALIDATION : {val_df['date'].min()} to {val_df['date'].max()} | Rows: {len(val_df)}")
    print(f"TEST       : {test_df['date'].min()} to {test_df['date'].max()} | Rows: {len(test_df)}")

    # Target stats
    for name, df in [('Train', train_df), ('Validation', val_df), ('Test', test_df)]:
        pc = df['patient_count']
        print(f"{name:<10} Target Stats - Min: {pc.min():3d}, Max: {pc.max():3d}, Mean: {pc.mean():6.2f}, Median: {pc.median():6.2f}, Std: {pc.std():6.2f}")

    # 2. FEATURE COMPARISON BETWEEN TEST.CSV AND REAL-TIME FUTURE FORECASTING
    print("\n--- 2. FEATURE COMPARISON & DISCREPANCY ANALYSIS ---")

    # Variation A: Pre-computed test.csv features (Original Test Evaluation)
    X_a = test_df[feature_cols].astype(float)
    y_true = test_df['patient_count'].values
    preds_a = np.maximum(0, np.round(xgboost_predictor.model.predict(X_a))).astype(int)

    # Variation B: Phase 12A Backtest (Uses prepare_future_features, fallback D-1 weather/resources)
    # Fast vectorized calculation of Var B: shift raw weather/resources per department by 1 day
    fe_sorted = fe_df.sort_values(['department', 'date']).reset_index(drop=True)
    raw_env_cols = ['doctors_available', 'nurses_available', 'specialists_available', 'beds_available', 
                    'opd_rooms_available', 'temperature_c', 'humidity', 'rainfall_mm', 'aqi', 'pm25', 'pm10']
    
    df_var_b = fe_sorted.copy()
    for col in raw_env_cols:
        df_var_b[col] = df_var_b.groupby('department')[col].shift(1)
        df_var_b[col] = df_var_b.groupby('department')[col].ffill().bfill()
        
    test_var_b = df_var_b[df_var_b['date'].dt.year == 2025].sort_values(['date', 'department']).reset_index(drop=True)
    X_b = test_var_b[feature_cols].astype(float)
    preds_b = np.maximum(0, np.round(xgboost_predictor.model.predict(X_b))).astype(int)

    # Variation C: Recomputed lag features BUT with exact actual day D weather/resources (Variation C should match Variation A if lag formulas match!)
    test_var_c = fe_sorted[fe_sorted['date'].dt.year == 2025].sort_values(['date', 'department']).reset_index(drop=True)
    X_c = test_var_c[feature_cols].astype(float)
    preds_c = np.maximum(0, np.round(xgboost_predictor.model.predict(X_c))).astype(int)

    def print_metrics_summary(label, yt, yp):
        mae = float(mean_absolute_error(yt, yp))
        rmse = float(root_mean_squared_error(yt, yp))
        r2 = float(r2_score(yt, yp))
        mape = safe_mape(yt, yp)
        print(f"{label:<65}: MAE={mae:7.4f}, RMSE={rmse:7.4f}, MAPE={mape:6.4f}%, R2={r2:6.4f}")
        return mae, rmse, mape, r2

    print_metrics_summary("Variation A (test.csv precomputed features - actual weather/resources)", y_true, preds_a)
    print_metrics_summary("Variation B (Phase 12A Backtest - D-1 weather/resources fallback)", y_true, preds_b)
    print_metrics_summary("Variation C (Recomputed features - actual day D weather/resources)", y_true, preds_c)

    # Inspect feature discrepancies between test.csv (X_a) and Phase 12A Backtest (X_b)
    diff_cols = []
    for col in feature_cols:
        diff = np.abs(X_a[col].values - X_b[col].values)
        max_diff = np.max(diff)
        mean_diff = np.mean(diff)
        if max_diff > 1e-4:
            diff_cols.append({'feature': col, 'mean_diff': mean_diff, 'max_diff': max_diff})

    diff_summary_df = pd.DataFrame(diff_cols).sort_values('mean_diff', ascending=False)
    print(f"\nTotal features with differences between test.csv and Phase 12A Backtest: {len(diff_summary_df)}")
    if not diff_summary_df.empty:
        print(diff_summary_df.to_string(index=False))

    # 3. DEPARTMENT-WISE ERROR ANALYSIS (Phase 12A Backtest - Var B)
    test_eval_df = test_df[['date', 'department', 'patient_count']].copy()
    test_eval_df['actual'] = y_true
    test_eval_df['predicted'] = preds_b
    test_eval_df['error'] = preds_b - y_true
    test_eval_df['abs_error'] = np.abs(test_eval_df['error'])
    test_eval_df['pct_error'] = (test_eval_df['abs_error'] / np.maximum(y_true, 1)) * 100

    print("\n--- 3. DEPARTMENT-WISE ERROR ANALYSIS (Phase 12A Backtest) ---")
    dept_metrics = []
    for dept, group in test_eval_df.groupby('department'):
        yt = group['actual'].values
        yp = group['predicted'].values
        d_mae = float(mean_absolute_error(yt, yp))
        d_rmse = float(root_mean_squared_error(yt, yp))
        d_r2 = float(r2_score(yt, yp))
        d_mape = safe_mape(yt, yp)
        dept_metrics.append({
            'Department': dept,
            'MAE': round(d_mae, 4),
            'RMSE': round(d_rmse, 4),
            'MAPE': round(d_mape, 4),
            'R2': round(d_r2, 4),
            'Records': len(group)
        })

    dept_metrics_df = pd.DataFrame(dept_metrics).sort_values('MAPE', ascending=False)
    print(dept_metrics_df.to_string(index=False))

    # 4. TIME-WISE ERROR ANALYSIS
    test_eval_df['date_dt'] = pd.to_datetime(test_eval_df['date'])
    test_eval_df['month'] = test_eval_df['date_dt'].dt.month
    test_eval_df['weekday'] = test_eval_df['date_dt'].dt.weekday

    print("\n--- 4. TIME-WISE ERROR ANALYSIS ---")
    print("\nError by Month:")
    month_metrics = []
    for m, grp in test_eval_df.groupby('month'):
        month_metrics.append({
            'Month': m,
            'MAE': round(mean_absolute_error(grp['actual'], grp['predicted']), 4),
            'MAPE': round(safe_mape(grp['actual'], grp['predicted']), 4),
            'Records': len(grp)
        })
    print(pd.DataFrame(month_metrics).to_string(index=False))

    print("\nError by Weekday (0=Mon, 6=Sun):")
    weekday_metrics = []
    for w, grp in test_eval_df.groupby('weekday'):
        weekday_metrics.append({
            'Weekday': w,
            'MAE': round(mean_absolute_error(grp['actual'], grp['predicted']), 4),
            'MAPE': round(safe_mape(grp['actual'], grp['predicted']), 4),
            'Records': len(grp)
        })
    print(pd.DataFrame(weekday_metrics).to_string(index=False))

    # 5. TOP WORST PREDICTIONS TABLE (20 RECORDS)
    print("\n--- 5. TOP 20 WORST PREDICTIONS TABLE ---")
    worst_20 = test_eval_df.sort_values('abs_error', ascending=False).head(20)
    display_cols = ['date', 'department', 'actual', 'predicted', 'abs_error', 'pct_error']
    print(worst_20[display_cols].to_string(index=False))

    # 6. GENERATE VISUALIZATIONS
    print("\n--- 6. GENERATING VISUALIZATIONS ---")
    plt.style.use('ggplot')

    # Chart 1: Actual vs Predicted Scatter
    plt.figure(figsize=(9, 6))
    plt.scatter(test_eval_df['actual'], test_eval_df['predicted'], alpha=0.4, color='#2b5c8f')
    m_val = max(test_eval_df['actual'].max(), test_eval_df['predicted'].max())
    plt.plot([0, m_val], [0, m_val], 'r--', lw=2, label='Ideal 1:1')
    plt.title('Phase 12B Investigation: Actual vs Predicted Demand (Backtest)', fontsize=13, fontweight='bold')
    plt.xlabel('Actual Patient Count')
    plt.ylabel('Predicted Patient Count')
    plt.legend()
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_phase12b_actual_vs_pred.png'), dpi=300)
    plt.close()

    # Chart 2: Prediction Error Over Time
    plt.figure(figsize=(12, 5))
    plt.plot(test_eval_df['date_dt'], test_eval_df['error'], alpha=0.6, color='#c0392b', lw=1)
    plt.axhline(0, color='black', linestyle='--', alpha=0.7)
    plt.title('Phase 12B Investigation: Prediction Error Over Time (2025)', fontsize=13, fontweight='bold')
    plt.xlabel('Date')
    plt.ylabel('Error (Predicted - Actual)')
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_phase12b_error_timeline.png'), dpi=300)
    plt.close()

    # Chart 3: Error by Department
    plt.figure(figsize=(10, 6))
    y_pos = np.arange(len(dept_metrics_df))
    plt.barh(y_pos, dept_metrics_df['MAPE'], color='#2ea44f')
    plt.yticks(y_pos, dept_metrics_df['Department'])
    plt.gca().invert_yaxis()
    plt.title('Phase 12B Investigation: MAPE by Department (%)', fontsize=13, fontweight='bold')
    plt.xlabel('MAPE (%)')
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_phase12b_error_by_dept.png'), dpi=300)
    plt.close()

    # Chart 4: Error by Month
    m_df = pd.DataFrame(month_metrics)
    plt.figure(figsize=(10, 5))
    plt.bar(m_df['Month'], m_df['MAPE'], color='#3498db')
    plt.title('Phase 12B Investigation: MAPE by Month', fontsize=13, fontweight='bold')
    plt.xlabel('Month')
    plt.ylabel('MAPE (%)')
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_phase12b_error_by_month.png'), dpi=300)
    plt.close()

    # Chart 5: Error Distribution
    plt.figure(figsize=(9, 5))
    plt.hist(test_eval_df['error'], bins=40, color='#8e44ad', alpha=0.7, edgecolor='black')
    plt.title('Phase 12B Investigation: Residual Error Distribution', fontsize=13, fontweight='bold')
    plt.xlabel('Error (Predicted - Actual)')
    plt.ylabel('Frequency')
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_phase12b_error_dist.png'), dpi=300)
    plt.close()

    print("Saved 5 visualization charts to evaluation directory successfully.")

if __name__ == "__main__":
    run_investigation()
