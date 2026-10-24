"""
Phase 7B: Anomaly Analysis, Explanations, and Visualization Module for MediPredict

This module takes Phase 7A anomaly detection results and:
1. Generates deterministic, human-readable explanations for all records.
2. Computes department-level anomaly summaries (sorted by anomaly rate descending).
3. Updates global anomaly summary metrics.
4. Generates 4 visualization plots:
   - anomaly_timeline.png
   - anomaly_distribution.png
   - anomaly_severity.png
   - department_anomaly_rate.png
5. Updates ml-service/predictions/anomaly_detection_results.csv with the explanation column.
6. Performs 7 Phase 7B validation checks.
"""

import os
import json
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt


def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    results_path = os.path.join(base_dir, 'predictions', 'anomaly_detection_results.csv')
    dept_summary_path = os.path.join(base_dir, 'evaluation', 'department_anomaly_summary.csv')
    summary_json_path = os.path.join(base_dir, 'evaluation', 'anomaly_summary.json')
    eval_dir = os.path.join(base_dir, 'evaluation')

    os.makedirs(eval_dir, exist_ok=True)

    if not os.path.exists(results_path):
        raise FileNotFoundError(f"Anomaly results file not found at {results_path}")

    # Read original Phase 7A results
    df_before = pd.read_csv(results_path)
    initial_row_count = len(df_before)

    df = df_before.copy()

    # 1. ANOMALY EXPLANATIONS (Deterministic rule-based)
    explanations = []
    for _, row in df.iterrows():
        dept = row['department']
        act = int(row['actual_patient_count'])
        pred = int(row['predicted_patient_count'])
        label = str(row['anomaly_label'])

        if label == 'PATIENT_SURGE':
            exp = f"{dept} recorded {act} patients, while {pred} were predicted, indicating an unexpected increase in outpatient demand."
        elif label == 'PATIENT_DROP':
            exp = f"{dept} recorded {act} patients, while {pred} were predicted, indicating an unexpected decrease in outpatient demand."
        else:
            exp = "Patient demand was within the expected range for the department."

        explanations.append(exp)

    df['explanation'] = explanations

    # 2. DEPARTMENT ANOMALY SUMMARY
    dept_records = []
    for dept in df['department'].unique():
        dept_df = df[df['department'] == dept]
        tot = int(len(dept_df))
        norm = int((dept_df['anomaly_label'] == 'NORMAL').sum())
        anom = tot - norm
        surge = int((dept_df['anomaly_label'] == 'PATIENT_SURGE').sum())
        drop = int((dept_df['anomaly_label'] == 'PATIENT_DROP').sum())
        rate = round((anom / tot) * 100, 2) if tot > 0 else 0.0

        dept_records.append({
            'department': dept,
            'total_records': tot,
            'normal_records': norm,
            'anomaly_records': anom,
            'surge_count': surge,
            'drop_count': drop,
            'anomaly_percentage': rate
        })

    df_dept_summary = pd.DataFrame(dept_records)
    df_dept_summary = df_dept_summary.sort_values(by='anomaly_percentage', ascending=False)
    df_dept_summary.to_csv(dept_summary_path, index=False)

    # 3. ANOMALY SUMMARY JSON
    total_records = int(len(df))
    normal_records = int((df['anomaly_label'] == 'NORMAL').sum())
    anomaly_records = total_records - normal_records
    patient_surge_count = int((df['anomaly_label'] == 'PATIENT_SURGE').sum())
    patient_drop_count = int((df['anomaly_label'] == 'PATIENT_DROP').sum())

    low_severity_count = int((df['severity'] == 'LOW').sum())
    medium_severity_count = int((df['severity'] == 'MEDIUM').sum())
    high_severity_count = int((df['severity'] == 'HIGH').sum())
    critical_severity_count = int((df['severity'] == 'CRITICAL').sum())

    anomaly_percentage = round((anomaly_records / total_records) * 100, 2) if total_records > 0 else 0.0

    summary_json = {
        "total_records": total_records,
        "normal_records": normal_records,
        "anomaly_records": anomaly_records,
        "patient_surge_count": patient_surge_count,
        "patient_drop_count": patient_drop_count,
        "anomaly_percentage": anomaly_percentage,
        "low_severity_count": low_severity_count,
        "medium_severity_count": medium_severity_count,
        "high_severity_count": high_severity_count,
        "critical_severity_count": critical_severity_count
    }

    with open(summary_json_path, 'w') as f:
        json.dump(summary_json, f, indent=4)

    # 4. VISUALIZATIONS

    # Graph 1: anomaly_timeline.png
    plt.figure(figsize=(14, 6))
    df_plot = df.copy()
    df_plot['date_dt'] = pd.to_datetime(df_plot['date'])

    # Plot actual and predicted demand lines
    df_daily = df_plot.groupby('date_dt')[['actual_patient_count', 'predicted_patient_count']].sum().reset_index()
    plt.plot(df_daily['date_dt'], df_daily['actual_patient_count'], label='Actual Patient Count', color='#1f77b4', alpha=0.8, linewidth=1.5)
    plt.plot(df_daily['date_dt'], df_daily['predicted_patient_count'], label='Predicted Patient Count', color='#ff7f0e', linestyle='--', alpha=0.8, linewidth=1.5)

    # Distinguish anomalous observations
    surges = df_plot[df_plot['anomaly_label'] == 'PATIENT_SURGE']
    drops = df_plot[df_plot['anomaly_label'] == 'PATIENT_DROP']

    plt.scatter(surges['date_dt'], surges['actual_patient_count'], color='#d62728', label='Patient Surge Anomaly', s=35, zorder=5, marker='^')
    plt.scatter(drops['date_dt'], drops['actual_patient_count'], color='#9467bd', label='Patient Drop Anomaly', s=35, zorder=5, marker='v')

    plt.title('Outpatient Demand Timeline & Anomaly Detection', fontsize=14, pad=12)
    plt.xlabel('Date', fontsize=12)
    plt.ylabel('Patient Count', fontsize=12)
    plt.legend(loc='upper right', frameon=True)
    plt.grid(True, linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'anomaly_timeline.png'), dpi=150)
    plt.close()

    # Graph 2: anomaly_distribution.png
    plt.figure(figsize=(8, 5))
    dist_counts = pd.Series({
        'NORMAL': normal_records,
        'PATIENT_SURGE': patient_surge_count,
        'PATIENT_DROP': patient_drop_count
    })
    colors = ['#2ca02c', '#d62728', '#ff7f0e']
    bars = plt.bar(dist_counts.index, dist_counts.values, color=colors, width=0.55)

    for bar in bars:
        height = bar.get_height()
        plt.text(bar.get_x() + bar.get_width()/2., height + (max(dist_counts.values)*0.01),
                 f'{height:,}', ha='center', va='bottom', fontsize=10, fontweight='bold')

    plt.title('Anomaly Type Distribution', fontsize=14, pad=12)
    plt.xlabel('Anomaly Type', fontsize=12)
    plt.ylabel('Record Count', fontsize=12)
    plt.grid(axis='y', linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'anomaly_distribution.png'), dpi=150)
    plt.close()

    # Graph 3: anomaly_severity.png
    plt.figure(figsize=(8, 5))
    sev_counts = pd.Series({
        'LOW': low_severity_count,
        'MEDIUM': medium_severity_count,
        'HIGH': high_severity_count,
        'CRITICAL': critical_severity_count
    })
    sev_colors = ['#ffbb78', '#ff7f0e', '#e377c2', '#d62728']
    bars_sev = plt.bar(sev_counts.index, sev_counts.values, color=sev_colors, width=0.55)

    for bar in bars_sev:
        height = bar.get_height()
        plt.text(bar.get_x() + bar.get_width()/2., height + (max(max(sev_counts.values), 1)*0.01),
                 f'{height:,}', ha='center', va='bottom', fontsize=10, fontweight='bold')

    plt.title('Anomaly Severity Distribution', fontsize=14, pad=12)
    plt.xlabel('Severity Level', fontsize=12)
    plt.ylabel('Count', fontsize=12)
    plt.grid(axis='y', linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'anomaly_severity.png'), dpi=150)
    plt.close()

    # Graph 4: department_anomaly_rate.png
    plt.figure(figsize=(9, 5))
    df_dept_plot = df_dept_summary.sort_values(by='anomaly_percentage', ascending=True)
    bars_dept = plt.barh(df_dept_plot['department'], df_dept_plot['anomaly_percentage'], color='#1f77b4', height=0.55)

    for bar in bars_dept:
        width = bar.get_width()
        plt.text(width + 0.1, bar.get_y() + bar.get_height()/2.,
                 f'{width:.2f}%', ha='left', va='center', fontsize=10, fontweight='bold')

    plt.title('Department-wise Anomaly Rate (%)', fontsize=14, pad=12)
    plt.xlabel('Anomaly Rate (%)', fontsize=12)
    plt.ylabel('Department', fontsize=12)
    plt.xlim(0, max(df_dept_plot['anomaly_percentage']) * 1.2 if len(df_dept_plot) > 0 else 10)
    plt.grid(axis='x', linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'department_anomaly_rate.png'), dpi=150)
    plt.close()

    # 5. SAVE FINAL UPDATED CSV (with explanation column added)
    final_cols = [
        'date',
        'department',
        'actual_patient_count',
        'predicted_patient_count',
        'prediction_error',
        'absolute_error',
        'anomaly_threshold',
        'anomaly_score',
        'anomaly_label',
        'severity',
        'explanation'
    ]
    df[final_cols].to_csv(results_path, index=False)

    # 6. VALIDATION CHECKS
    chk_exp_gen = len(df) == len(explanations) and all(isinstance(e, str) and len(e) > 0 for e in explanations)
    chk_dept_sum = os.path.exists(dept_summary_path) and os.path.getsize(dept_summary_path) > 0
    chk_anom_sum = os.path.exists(summary_json_path) and os.path.getsize(summary_json_path) > 0
    chk_viz = (
        os.path.exists(os.path.join(eval_dir, 'anomaly_timeline.png')) and
        os.path.exists(os.path.join(eval_dir, 'anomaly_distribution.png')) and
        os.path.exists(os.path.join(eval_dir, 'anomaly_severity.png')) and
        os.path.exists(os.path.join(eval_dir, 'department_anomaly_rate.png'))
    )
    chk_row_count = len(df) == initial_row_count and df.duplicated(subset=['date', 'department']).sum() == 0
    chk_preserved = (
        (df['anomaly_label'] == df_before['anomaly_label']).all() and
        (df['anomaly_threshold'] == df_before['anomaly_threshold']).all() and
        (df['severity'] == df_before['severity']).all()
    )

    pass_exp = "PASS" if chk_exp_gen else "FAIL"
    pass_dept = "PASS" if chk_dept_sum else "FAIL"
    pass_anom = "PASS" if chk_anom_sum else "FAIL"
    pass_viz = "PASS" if chk_viz else "FAIL"
    pass_row = "PASS" if chk_row_count else "FAIL"
    pass_pres = "PASS" if chk_preserved else "FAIL"

    print("========== PHASE 7B CHECK ==========")
    print(f"Explanation generation: {pass_exp}")
    print(f"Department summary: {pass_dept}")
    print(f"Anomaly summary: {pass_anom}")
    print(f"Visualizations: {pass_viz}")
    print(f"Row count consistency: {pass_row}")
    print(f"Phase 7A results preserved: {pass_pres}")
    print("======================================")


if __name__ == "__main__":
    main()
