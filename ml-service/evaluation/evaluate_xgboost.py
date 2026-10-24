import pandas as pd
import numpy as np
import xgboost as xgb
import os
import json
import matplotlib.pyplot as plt
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

def safe_mape(y_true, y_pred):
    y_true, y_pred = np.array(y_true), np.array(y_pred)
    # Avoid division by zero by replacing 0 with a small epsilon or mask it out
    mask = y_true != 0
    if not np.any(mask):
        return 0.0
    return np.mean(np.abs((y_true[mask] - y_pred[mask]) / y_true[mask])) * 100

def evaluate_xgboost():
    print("Starting XGBoost Evaluation Pipeline...")
    
    # Paths
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    
    train_path = os.path.join(project_root, 'ml-service', 'processed', 'train.csv')
    val_path = os.path.join(project_root, 'ml-service', 'processed', 'validation.csv')
    test_path = os.path.join(project_root, 'ml-service', 'processed', 'test.csv')
    
    model_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_outpatient_model.json')
    features_path = os.path.join(project_root, 'ml-service', 'models', 'xgboost_features.json')
    
    preds_output_path = os.path.join(project_root, 'ml-service', 'predictions', 'xgboost_test_predictions.csv')
    metrics_output_path = os.path.join(project_root, 'ml-service', 'evaluation', 'xgboost_metrics.json')
    
    eval_dir = os.path.join(project_root, 'ml-service', 'evaluation')
    os.makedirs(eval_dir, exist_ok=True)
    os.makedirs(os.path.dirname(preds_output_path), exist_ok=True)
    
    # 1. Load feature names
    with open(features_path, 'r') as f:
        feature_cols = json.load(f)
        
    # 2. Load model
    model = xgb.XGBRegressor()
    model.load_model(model_path)
    
    # Function to load and predict
    def get_metrics_and_preds(filepath, split_name):
        df = pd.read_csv(filepath)
        X = df[feature_cols]
        y_true = df['patient_count']
        
        y_pred = model.predict(X)
        
        # Calculate metrics
        mae = mean_absolute_error(y_true, y_pred)
        rmse = root_mean_squared_error(y_true, y_pred)
        r2 = r2_score(y_true, y_pred)
        mape = safe_mape(y_true, y_pred)
        
        metrics = {
            'MAE': float(mae),
            'RMSE': float(rmse),
            'R2': float(r2),
            'MAPE': float(mape)
        }
        return df, y_true, y_pred, metrics

    # Evaluate Train
    _, _, _, train_metrics = get_metrics_and_preds(train_path, 'train')
    
    # Evaluate Validation
    _, _, _, val_metrics = get_metrics_and_preds(val_path, 'validation')
    
    # Evaluate Test
    test_df, test_y_true, test_y_pred, test_metrics = get_metrics_and_preds(test_path, 'test')
    
    # 3. Create Test Predictions DataFrame
    test_preds_df = pd.DataFrame({
        'date': test_df['date'],
        'department': test_df['department'],
        'actual_patient_count': test_y_true,
        'predicted_patient_count': np.round(test_y_pred).astype(int) # Usually count predictions should be integer
    })
    
    test_preds_df['prediction_error'] = test_preds_df['predicted_patient_count'] - test_preds_df['actual_patient_count']
    test_preds_df['absolute_error'] = np.abs(test_preds_df['prediction_error'])
    # safe percentage error
    test_preds_df['percentage_error'] = np.where(
        test_preds_df['actual_patient_count'] == 0, 
        0, 
        (test_preds_df['absolute_error'] / np.maximum(test_preds_df['actual_patient_count'], 1)) * 100
    )
    
    test_preds_df.to_csv(preds_output_path, index=False)
    
    # 4. Save metrics to JSON
    all_metrics = {
        'train': train_metrics,
        'validation': val_metrics,
        'test': test_metrics
    }
    with open(metrics_output_path, 'w') as f:
        json.dump(all_metrics, f, indent=4)
        
    # 5. Visualizations
    
    # Actual vs Predicted (Test Set)
    plt.figure(figsize=(10, 6))
    plt.scatter(test_y_true, test_y_pred, alpha=0.5, color='blue')
    
    # Perfect prediction line
    max_val = max(np.max(test_y_true), np.max(test_y_pred))
    min_val = min(np.min(test_y_true), np.min(test_y_pred))
    plt.plot([min_val, max_val], [min_val, max_val], 'r--', lw=2)
    
    plt.title('XGBoost: Actual vs Predicted Patient Count (Test Set)')
    plt.xlabel('Actual Patient Count')
    plt.ylabel('Predicted Patient Count')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_actual_vs_predicted.png'), dpi=300)
    plt.close()
    
    # Residuals
    residuals = test_y_true - test_y_pred
    plt.figure(figsize=(10, 6))
    plt.scatter(test_y_pred, residuals, alpha=0.5, color='purple')
    plt.axhline(y=0, color='r', linestyle='--')
    plt.title('XGBoost: Residuals vs Predicted')
    plt.xlabel('Predicted Patient Count')
    plt.ylabel('Residuals (Actual - Predicted)')
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_residuals.png'), dpi=300)
    plt.close()
    
    # Feature Importance (Top 15)
    plt.figure(figsize=(12, 8))
    # Get feature importances from model (default weight or gain depending on version, weight is often default)
    # We can use model.feature_importances_ and sort them
    importances = model.feature_importances_
    indices = np.argsort(importances)[::-1][:15] # Top 15
    top_features = [feature_cols[i] for i in indices]
    top_importances = importances[indices]
    
    # Plot horizontal bar chart
    plt.barh(range(len(top_features)), top_importances, color='teal')
    plt.yticks(range(len(top_features)), top_features)
    plt.gca().invert_yaxis() # Highest at the top
    plt.title('XGBoost: Top 15 Feature Importances')
    plt.xlabel('Relative Importance')
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'xgboost_feature_importance.png'), dpi=300)
    plt.close()
    
    # 6. Print Final Report
    print("\n========== XGBOOST EVALUATION ==========\n")
    
    def print_metrics(name, m):
        print(f"{name.upper()}")
        print(f"MAE: {m['MAE']:.4f}")
        print(f"RMSE: {m['RMSE']:.4f}")
        print(f"R²: {m['R2']:.4f}")
        print(f"MAPE: {m['MAPE']:.4f}%\n")
        
    print_metrics("train", train_metrics)
    print_metrics("validation", val_metrics)
    print_metrics("test", test_metrics)
    
    print("=========================================\n")

if __name__ == "__main__":
    evaluate_xgboost()
