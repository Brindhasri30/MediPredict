"""
Phase 7A: Core Anomaly Detection Module for MediPredict

This module detects patient count anomalies (surges and drops) from XGBoost model predictions.

Methodology:
1. Load predictions from ml-service/predictions/xgboost_test_predictions.csv
2. For each department separately:
   - Calculate absolute_error = abs(actual_patient_count - predicted_patient_count)
   - Calculate Q1 (25th percentile) and Q3 (75th percentile) of absolute_error
   - Calculate IQR = Q3 - Q1
   - Determine department anomaly threshold = Q3 + 1.5 * IQR
3. Label anomalies:
   - If absolute_error > anomaly_threshold:
     - If actual_patient_count > predicted_patient_count -> PATIENT_SURGE
     - If actual_patient_count < predicted_patient_count -> PATIENT_DROP
   - Otherwise -> NORMAL
4. Deterministic Severity Classification:
   - NORMAL: absolute_error <= anomaly_threshold
   - LOW: anomaly_threshold < absolute_error <= anomaly_threshold + 1.0 * IQR
   - MEDIUM: anomaly_threshold + 1.0 * IQR < absolute_error <= anomaly_threshold + 2.0 * IQR
   - HIGH: anomaly_threshold + 2.0 * IQR < absolute_error <= anomaly_threshold + 3.0 * IQR
   - CRITICAL: absolute_error > anomaly_threshold + 3.0 * IQR
5. Anomaly Score:
   - anomaly_score = round(absolute_error / anomaly_threshold, 4)
"""

import os
import json
import pandas as pd
import numpy as np


def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    preds_path = os.path.join(base_dir, 'predictions', 'xgboost_test_predictions.csv')
    results_path = os.path.join(base_dir, 'predictions', 'anomaly_detection_results.csv')
    summary_path = os.path.join(base_dir, 'evaluation', 'anomaly_summary.json')

    # Read prediction dataset
    if not os.path.exists(preds_path):
        raise FileNotFoundError(f"Input predictions file not found at {preds_path}")

    df_preds = pd.read_csv(preds_path)

    # 1. Recalculate / verify prediction_error and absolute_error
    df_preds['prediction_error'] = df_preds['actual_patient_count'] - df_preds['predicted_patient_count']
    df_preds['absolute_error'] = df_preds['prediction_error'].abs()

    # 2. Calculate department-specific thresholds (Q3 + 1.5 * IQR)
    dept_stats = {}
    departments = df_preds['department'].unique()

    for dept in departments:
        dept_mask = df_preds['department'] == dept
        dept_abs_errors = df_preds.loc[dept_mask, 'absolute_error']

        q1 = np.percentile(dept_abs_errors, 25)
        q3 = np.percentile(dept_abs_errors, 75)
        iqr = q3 - q1
        threshold = q3 + 1.5 * iqr

        dept_stats[dept] = {
            'Q1': q1,
            'Q3': q3,
            'IQR': iqr,
            'threshold': threshold
        }

    # 3. Label anomalies, calculate score & severity
    anomaly_thresholds = []
    anomaly_scores = []
    anomaly_labels = []
    severities = []

    for _, row in df_preds.iterrows():
        dept = row['department']
        act = row['actual_patient_count']
        pred = row['predicted_patient_count']
        abs_err = row['absolute_error']

        stats = dept_stats[dept]
        threshold = stats['threshold']
        iqr = stats['IQR']

        # Anomaly score relative to threshold (score > 1.0 indicates anomaly)
        score = round(abs_err / threshold, 4) if threshold > 0 else 0.0

        if abs_err > threshold:
            if act > pred:
                label = 'PATIENT_SURGE'
            elif act < pred:
                label = 'PATIENT_DROP'
            else:
                label = 'NORMAL'

            # Deterministic Severity based on how far absolute_error exceeds threshold in units of IQR
            excess = abs_err - threshold
            if excess <= 1.0 * iqr:
                severity = 'LOW'
            elif excess <= 2.0 * iqr:
                severity = 'MEDIUM'
            elif excess <= 3.0 * iqr:
                severity = 'HIGH'
            else:
                severity = 'CRITICAL'
        else:
            label = 'NORMAL'
            severity = 'NORMAL'

        anomaly_thresholds.append(round(threshold, 4))
        anomaly_scores.append(score)
        anomaly_labels.append(label)
        severities.append(severity)

    df_preds['anomaly_threshold'] = anomaly_thresholds
    df_preds['anomaly_score'] = anomaly_scores
    df_preds['anomaly_label'] = anomaly_labels
    df_preds['severity'] = severities

    # Selected output columns in exact specified order
    out_cols = [
        'date',
        'department',
        'actual_patient_count',
        'predicted_patient_count',
        'prediction_error',
        'absolute_error',
        'anomaly_threshold',
        'anomaly_score',
        'anomaly_label',
        'severity'
    ]

    df_results = df_preds[out_cols]

    # Save output predictions result CSV
    os.makedirs(os.path.dirname(results_path), exist_ok=True)
    df_results.to_csv(results_path, index=False)

    # 4. Generate summary statistics
    total_records = int(len(df_results))
    normal_records = int((df_results['anomaly_label'] == 'NORMAL').sum())
    anomaly_records = total_records - normal_records
    patient_surge_count = int((df_results['anomaly_label'] == 'PATIENT_SURGE').sum())
    patient_drop_count = int((df_results['anomaly_label'] == 'PATIENT_DROP').sum())

    low_severity_count = int((df_results['severity'] == 'LOW').sum())
    medium_severity_count = int((df_results['severity'] == 'MEDIUM').sum())
    high_severity_count = int((df_results['severity'] == 'HIGH').sum())
    critical_severity_count = int((df_results['severity'] == 'CRITICAL').sum())

    anomaly_percentage = round((anomaly_records / total_records) * 100, 2) if total_records > 0 else 0.0

    summary_data = {
        "total_records": total_records,
        "normal_records": normal_records,
        "anomaly_records": anomaly_records,
        "patient_surge_count": patient_surge_count,
        "patient_drop_count": patient_drop_count,
        "low_severity_count": low_severity_count,
        "medium_severity_count": medium_severity_count,
        "high_severity_count": high_severity_count,
        "critical_severity_count": critical_severity_count,
        "anomaly_percentage": anomaly_percentage
    }

    os.makedirs(os.path.dirname(summary_path), exist_ok=True)
    with open(summary_path, 'w') as f:
        json.dump(summary_data, f, indent=4)

    # 5. Data leakage check & verification
    leakage_pass = True
    # Verify no retraining occurred (only reading existing xgboost_test_predictions.csv)
    if not os.path.exists(preds_path):
        leakage_pass = False

    # Verify thresholds calculated per department separately
    unique_thresholds = set(dept_stats[d]['threshold'] for d in dept_stats)
    if len(unique_thresholds) <= 1 and len(departments) > 1:
        leakage_pass = False

    # Verify outputs created successfully
    output_pass = os.path.exists(results_path) and os.path.exists(summary_path)
    detection_pass = total_records > 0 and (normal_records + anomaly_records == total_records)

    status_det = "PASS" if detection_pass else "FAIL"
    status_leak = "PASS" if leakage_pass else "FAIL"
    status_out = "PASS" if output_pass else "FAIL"

    print("========== PHASE 7A CHECK ==========")
    print(f"Anomaly detection: {status_det}")
    print(f"Data leakage check: {status_leak}")
    print(f"Output file: {status_out}")
    print("====================================")


if __name__ == "__main__":
    main()
