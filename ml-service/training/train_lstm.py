import os
# Must set before importing keras
os.environ["KERAS_BACKEND"] = "torch"

import keras
import pandas as pd
import numpy as np
import json
import matplotlib.pyplot as plt
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

def safe_mape(y_true, y_pred):
    y_true, y_pred = np.array(y_true), np.array(y_pred)
    mask = y_true != 0
    if not np.any(mask):
        return 0.0
    return np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100

def create_dataset_sequences(df, feature_cols, target_col, scaler_X, lookback=14, prior_df=None):
    X, y, dates, depts = [], [], [], []
    for dept in df['department'].unique():
        dept_df = df[df['department'] == dept].sort_values('date')
        
        if prior_df is not None:
            prior_dept_df = prior_df[prior_df['department'] == dept].sort_values('date').tail(lookback)
            combined_df = pd.concat([prior_dept_df, dept_df])
        else:
            combined_df = dept_df
            
        # Scale features
        X_scaled = scaler_X.transform(combined_df[feature_cols]).astype(np.float32)
        y_data = combined_df[target_col].values.astype(np.float32)
        d_data = combined_df['date'].values
        
        for i in range(lookback, len(combined_df)):
            X.append(X_scaled[i-lookback : i])
            y.append(y_data[i])
            dates.append(d_data[i])
            depts.append(dept)
            
    return np.array(X), np.array(y), np.array(dates), np.array(depts)

def run_lstm_pipeline():
    print("Starting LSTM Pipeline for Phase 5...")
    
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    
    train_path = os.path.join(project_root, 'ml-service', 'processed', 'train.csv')
    val_path = os.path.join(project_root, 'ml-service', 'processed', 'validation.csv')
    test_path = os.path.join(project_root, 'ml-service', 'processed', 'test.csv')
    
    models_dir = os.path.join(project_root, 'ml-service', 'models')
    preds_dir = os.path.join(project_root, 'ml-service', 'predictions')
    eval_dir = os.path.join(project_root, 'ml-service', 'evaluation')
    
    for d in [models_dir, preds_dir, eval_dir]:
        os.makedirs(d, exist_ok=True)
        
    model_output_path = os.path.join(models_dir, 'lstm_outpatient_model.keras')
    preds_output_path = os.path.join(preds_dir, 'lstm_test_predictions.csv')
    metrics_output_path = os.path.join(eval_dir, 'lstm_metrics.json')
    
    # 1. Load Data
    train_df = pd.read_csv(train_path)
    val_df = pd.read_csv(val_path)
    test_df = pd.read_csv(test_path)
    
    train_df['date'] = pd.to_datetime(train_df['date'])
    val_df['date'] = pd.to_datetime(val_df['date'])
    test_df['date'] = pd.to_datetime(test_df['date'])
    
    target_col = 'patient_count'
    feature_cols = [
        'patient_count', 'temperature_c', 'humidity', 'rainfall_mm', 'aqi', 
        'pm25', 'pm10', 'holiday', 'weekday', 'month', 'doctors_available', 
        'nurses_available', 'specialists_available', 'beds_available', 'opd_rooms_available'
    ]
    
    # 2. Fit Scaler ONLY on training data features
    scaler_X = MinMaxScaler()
    scaler_X.fit(train_df[feature_cols])
    
    scaler_y = MinMaxScaler()
    scaler_y.fit(train_df[[target_col]])
    
    # 3. Create Sequences
    lookback = 14
    X_train, y_train_raw, dates_train, depts_train = create_dataset_sequences(
        train_df, feature_cols, target_col, scaler_X, lookback=lookback, prior_df=None
    )
    y_train = scaler_y.transform(y_train_raw.reshape(-1, 1)).flatten()
    
    X_val, y_val_raw, dates_val, depts_val = create_dataset_sequences(
        val_df, feature_cols, target_col, scaler_X, lookback=lookback, prior_df=train_df
    )
    y_val = scaler_y.transform(y_val_raw.reshape(-1, 1)).flatten()
    
    X_test, y_test_raw, dates_test, depts_test = create_dataset_sequences(
        test_df, feature_cols, target_col, scaler_X, lookback=lookback, prior_df=val_df
    )
    y_test = y_test_raw # We keep y_test unscaled for final evaluation
    
    # 4. Build LSTM Model
    model = keras.Sequential([
        keras.layers.Input(shape=(lookback, len(feature_cols))),
        keras.layers.LSTM(64, return_sequences=False),
        keras.layers.Dropout(0.2),
        keras.layers.Dense(32, activation='relu'),
        keras.layers.Dense(1, activation='linear')
    ])
    
    model.compile(optimizer=keras.optimizers.Adam(learning_rate=0.001, clipnorm=1.0), loss='mse')
    
    # 5. Train Model
    early_stop = keras.callbacks.EarlyStopping(monitor='val_loss', patience=10, restore_best_weights=True)
    
    print("Training LSTM Model...")
    model.fit(
        X_train, y_train,
        validation_data=(X_val, y_val),
        epochs=50,
        batch_size=32,
        callbacks=[early_stop],
        verbose=1
    )
    
    # 6. Save Model
    model.save(model_output_path)
    print(f"Model saved to {model_output_path}")
    
    # 7. Evaluate Model
    def evaluate(X, y_true):
        y_pred_scaled = model.predict(X, verbose=0)
        y_pred = scaler_y.inverse_transform(y_pred_scaled).flatten()
        metrics = {
            'MAE': float(mean_absolute_error(y_true, y_pred)),
            'RMSE': float(root_mean_squared_error(y_true, y_pred)),
            'R2': float(r2_score(y_true, y_pred)),
            'MAPE': float(safe_mape(y_true, y_pred))
        }
        return y_pred, metrics
        
    y_pred_train, train_metrics = evaluate(X_train, y_train_raw)
    y_pred_val, val_metrics = evaluate(X_val, y_val_raw)
    y_pred_test, test_metrics = evaluate(X_test, y_test_raw)
    
    # 8. Save Predictions
    test_preds_df = pd.DataFrame({
        'date': dates_test,
        'department': depts_test,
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
    
    # 9. Save Metrics
    all_metrics = {
        'train': train_metrics,
        'validation': val_metrics,
        'test': test_metrics
    }
    with open(metrics_output_path, 'w') as f:
        json.dump(all_metrics, f, indent=4)
        
    # 10. Visualizations
    # Actual vs Predicted
    plt.figure(figsize=(10, 6))
    plt.scatter(y_test, y_pred_test, alpha=0.5, color='cyan')
    max_val = max(np.max(y_test), np.max(y_pred_test))
    min_val = min(np.min(y_test), np.min(y_pred_test))
    plt.plot([min_val, max_val], [min_val, max_val], 'r--', lw=2)
    plt.title('LSTM: Actual vs Predicted Patient Count (Test Set)')
    plt.xlabel('Actual Patient Count')
    plt.ylabel('Predicted Patient Count')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'lstm_actual_vs_predicted.png'), dpi=300)
    plt.close()
    
    # Residuals
    residuals = y_test - y_pred_test
    plt.figure(figsize=(10, 6))
    plt.scatter(y_pred_test, residuals, alpha=0.5, color='magenta')
    plt.axhline(y=0, color='r', linestyle='--')
    plt.title('LSTM: Residuals vs Predicted')
    plt.xlabel('Predicted Patient Count')
    plt.ylabel('Residuals (Actual - Predicted)')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'lstm_residuals.png'), dpi=300)
    plt.close()
    
    # 11. Print Output Report
    print("\n========== LSTM EVALUATION ==========\n")
    def print_metrics(name, m):
        print(f"{name.upper()}")
        print(f"MAE: {m['MAE']:.4f}")
        print(f"RMSE: {m['RMSE']:.4f}")
        print(f"R²: {m['R2']:.4f}")
        print(f"MAPE: {m['MAPE']:.4f}%\n")
        
    print_metrics("train", train_metrics)
    print_metrics("validation", val_metrics)
    print_metrics("test", test_metrics)
    print("=====================================")
    
    # 12. Data Leakage Check
    print("\nPerforming Data Leakage Check...")
    
    # Overlap check
    train_dates = set(dates_train)
    val_dates = set(dates_val)
    test_dates = set(dates_test)
    
    overlap = len(train_dates & val_dates) + len(train_dates & test_dates) + len(val_dates & test_dates)
    leak_date = overlap > 0
    
    # Chronological check
    if len(train_dates) > 0 and len(val_dates) > 0 and len(test_dates) > 0:
        chrono_check = (max(train_dates) < min(val_dates)) and (max(val_dates) < min(test_dates))
    else:
        chrono_check = False
        
    if (not leak_date) and chrono_check:
        print("PASS: No overlapping dates found and chronological order is strictly maintained.")
    else:
        print("FAIL: Data leakage detected in chronological splits.")

if __name__ == "__main__":
    run_lstm_pipeline()
