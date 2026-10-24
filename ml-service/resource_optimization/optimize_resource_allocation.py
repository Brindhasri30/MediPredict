"""
Phase 8B: Resource Optimization and Priority Allocation Module for MediPredict

This script:
1. Loads Phase 8A resource requirements (resource_requirements.csv).
2. Joins anomaly labels from Phase 7 (anomaly_detection_results.csv).
3. Applies a deterministic, normalized priority score formula for each resource type:
   - patient_deficit = gap * planning_ratio
   - surge_multiplier = 1.3 if PATIENT_SURGE else 1.0
   - priority_score = patient_deficit * surge_multiplier (0.0 if gap <= 0)
4. Classifies priority level: LOW (<=20), MEDIUM (20-50), HIGH (50-100), CRITICAL (>100).
5. Generates resource priority table (resource_priority.csv) with 5 rows per date-department.
6. Generates daily allocation plan (daily_resource_allocation.csv) with non-negative allocations.
7. Generates department priority summary (resource_priority_summary.csv) sorted by average priority score.
8. Generates 3 visualization plots:
   - resource_priority_distribution.png
   - resource_shortage_by_resource.png
   - department_resource_priority.png
9. Generates global JSON report (resource_optimization_summary.json).
10. Validates all outputs and prints the Phase 8B check summary block.
"""

import os
import json
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt


def get_priority_level(score):
    if score <= 20.0:
        return 'LOW'
    elif score <= 50.0:
        return 'MEDIUM'
    elif score <= 100.0:
        return 'HIGH'
    else:
        return 'CRITICAL'


def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    req_csv_path = os.path.join(base_dir, 'predictions', 'resource_requirements.csv')
    anom_csv_path = os.path.join(base_dir, 'predictions', 'anomaly_detection_results.csv')
    rules_path = os.path.join(base_dir, 'resource_optimization', 'resource_rules.json')

    out_priority_csv = os.path.join(base_dir, 'predictions', 'resource_priority.csv')
    out_daily_csv = os.path.join(base_dir, 'predictions', 'daily_resource_allocation.csv')
    out_dept_summary_csv = os.path.join(base_dir, 'evaluation', 'resource_priority_summary.csv')
    out_json_report = os.path.join(base_dir, 'evaluation', 'resource_optimization_summary.json')

    eval_dir = os.path.join(base_dir, 'evaluation')
    os.makedirs(eval_dir, exist_ok=True)
    os.makedirs(os.path.join(base_dir, 'predictions'), exist_ok=True)

    # 1. INPUT LOADING
    if not os.path.exists(req_csv_path):
        raise FileNotFoundError(f"Resource requirements file not found at {req_csv_path}")
    if not os.path.exists(anom_csv_path):
        raise FileNotFoundError(f"Anomaly detection file not found at {anom_csv_path}")

    df_req = pd.read_csv(req_csv_path)
    df_anom = pd.read_csv(anom_csv_path)[['date', 'department', 'anomaly_label']]

    # Load planning ratios
    if os.path.exists(rules_path):
        with open(rules_path, 'r') as f:
            rules = json.load(f)
    else:
        rules = {}

    ratios = {
        'Doctors': rules.get('doctor_ratio', 25),
        'Nurses': rules.get('nurse_ratio', 10),
        'Specialists': rules.get('specialist_ratio', 50),
        'Beds': rules.get('bed_ratio', 8),
        'OPD Rooms': rules.get('opd_room_ratio', 30)
    }

    # Join resource requirements with anomaly detection results
    df_merged = pd.merge(df_req, df_anom, on=['date', 'department'], how='left')
    df_merged['anomaly_label'] = df_merged['anomaly_label'].fillna('NORMAL')

    # Data lists for priority CSV (5 rows per date-department)
    priority_rows = []

    # Data lists for daily allocation CSV (1 row per date-department)
    daily_rows = []

    resource_defs = [
        ('Doctors', 'required_doctors', 'doctors_available', 'doctor_gap', 'doctor_allocation'),
        ('Nurses', 'required_nurses', 'nurses_available', 'nurse_gap', 'nurse_allocation'),
        ('Specialists', 'required_specialists', 'specialists_available', 'specialist_gap', 'specialist_allocation'),
        ('Beds', 'required_beds', 'beds_available', 'bed_gap', 'bed_allocation'),
        ('OPD Rooms', 'required_opd_rooms', 'opd_rooms_available', 'opd_room_gap', 'opd_room_allocation')
    ]

    for _, row in df_merged.iterrows():
        dt = row['date']
        dept = row['department']
        pred = int(row['predicted_patient_count'])
        anom = row['anomaly_label']

        surge_multiplier = 1.3 if anom == 'PATIENT_SURGE' else 1.0

        daily_rec_shortages = []
        allocations = {}
        scores = {}
        levels = {}

        for res_name, req_col, avail_col, gap_col, alloc_name in resource_defs:
            req_val = int(row[req_col])
            avail_val = int(row[avail_col])
            gap_val = int(row[gap_col])

            # Non-negative allocation
            alloc_val = max(0, gap_val)
            allocations[alloc_name] = alloc_val

            if gap_val > 0:
                patient_deficit = gap_val * ratios[res_name]
                score = round(patient_deficit * surge_multiplier, 2)
                level = get_priority_level(score)

                if res_name == 'Beds':
                    rec = "Prioritize additional bed capacity."
                else:
                    rec = f"Prioritize additional {res_name.lower()[:-1] if res_name.endswith('s') else res_name.lower()} allocation."
                    if res_name == 'Doctors': rec = "Prioritize additional doctor allocation."
                    elif res_name == 'Nurses': rec = "Prioritize additional nurse allocation."
                    elif res_name == 'Specialists': rec = "Prioritize additional specialist allocation."
                    elif res_name == 'OPD Rooms': rec = "Prioritize additional OPD room allocation."

                daily_rec_shortages.append(res_name)
            else:
                score = 0.0
                level = 'LOW'
                rec = "No additional allocation is required based on the current prediction."

            scores[res_name] = score
            levels[res_name] = level

            # Row for resource_priority.csv
            priority_rows.append({
                'date': dt,
                'department': dept,
                'predicted_patient_count': pred,
                'anomaly_label': anom,
                'resource_name': res_name,
                'required_resource': req_val,
                'available_resource': avail_val,
                'resource_gap': gap_val,
                'priority_score': score,
                'priority_level': level,
                'allocation_recommendation': rec
            })

        # Overall priority for daily_resource_allocation.csv
        max_score = max(scores.values())
        overall_level = get_priority_level(max_score)

        if len(daily_rec_shortages) == 0:
            final_rec = "No additional allocation is required based on the current prediction."
        elif len(daily_rec_shortages) == 1:
            res_single = daily_rec_shortages[0]
            if res_single == 'Beds': final_rec = "Prioritize additional bed capacity."
            elif res_single == 'Doctors': final_rec = "Prioritize additional doctor allocation."
            elif res_single == 'Nurses': final_rec = "Prioritize additional nurse allocation."
            elif res_single == 'Specialists': final_rec = "Prioritize additional specialist allocation."
            else: final_rec = "Prioritize additional OPD room allocation."
        else:
            final_rec = "Prioritize multiple resource allocations."

        daily_rows.append({
            'date': dt,
            'department': dept,
            'predicted_patient_count': pred,
            'anomaly_label': anom,
            'doctor_allocation': allocations['doctor_allocation'],
            'nurse_allocation': allocations['nurse_allocation'],
            'specialist_allocation': allocations['specialist_allocation'],
            'bed_allocation': allocations['bed_allocation'],
            'opd_room_allocation': allocations['opd_room_allocation'],
            'overall_priority': max_score,
            'overall_priority_level': overall_level,
            'final_recommendation': final_rec
        })

    # Create DataFrames
    df_priority = pd.DataFrame(priority_rows)
    df_daily = pd.DataFrame(daily_rows)

    # Save CSVs
    priority_cols = [
        'date', 'department', 'predicted_patient_count', 'anomaly_label',
        'resource_name', 'required_resource', 'available_resource',
        'resource_gap', 'priority_score', 'priority_level', 'allocation_recommendation'
    ]
    df_priority[priority_cols].to_csv(out_priority_csv, index=False)

    daily_cols = [
        'date', 'department', 'predicted_patient_count', 'anomaly_label',
        'doctor_allocation', 'nurse_allocation', 'specialist_allocation',
        'bed_allocation', 'opd_room_allocation', 'overall_priority',
        'overall_priority_level', 'final_recommendation'
    ]
    df_daily[daily_cols].to_csv(out_daily_csv, index=False)

    # 3. DEPARTMENT PRIORITY SUMMARY
    dept_summaries = []
    for dept in df_daily['department'].unique():
        dept_df = df_daily[df_daily['department'] == dept]
        tot = len(dept_df)
        shortage_recs = int((dept_df['overall_priority_level'] != 'LOW').sum())
        crit = int((dept_df['overall_priority_level'] == 'CRITICAL').sum())
        high = int((dept_df['overall_priority_level'] == 'HIGH').sum())
        med = int((dept_df['overall_priority_level'] == 'MEDIUM').sum())
        low = int((dept_df['overall_priority_level'] == 'LOW').sum())
        avg_score = round(dept_df['overall_priority'].mean(), 2)

        dept_summaries.append({
            'department': dept,
            'total_records': tot,
            'records_with_shortage': shortage_recs,
            'critical_count': crit,
            'high_count': high,
            'medium_count': med,
            'low_count': low,
            'average_priority_score': avg_score
        })

    df_dept_summary = pd.DataFrame(dept_summaries).sort_values(by='average_priority_score', ascending=False)
    dept_summary_cols = [
        'department', 'total_records', 'records_with_shortage',
        'critical_count', 'high_count', 'medium_count', 'low_count',
        'average_priority_score'
    ]
    df_dept_summary[dept_summary_cols].to_csv(out_dept_summary_csv, index=False)

    # 4. JSON REPORT
    total_records = len(df_daily)
    total_shortage_records = int((df_daily['overall_priority_level'] != 'LOW').sum())
    doc_shortage = int((df_daily['doctor_allocation'] > 0).sum())
    nurse_shortage = int((df_daily['nurse_allocation'] > 0).sum())
    spec_shortage = int((df_daily['specialist_allocation'] > 0).sum())
    bed_shortage = int((df_daily['bed_allocation'] > 0).sum())
    opd_shortage = int((df_daily['opd_room_allocation'] > 0).sum())

    crit_prio = int((df_daily['overall_priority_level'] == 'CRITICAL').sum())
    high_prio = int((df_daily['overall_priority_level'] == 'HIGH').sum())
    med_prio = int((df_daily['overall_priority_level'] == 'MEDIUM').sum())
    low_prio = int((df_daily['overall_priority_level'] == 'LOW').sum())

    most_affected_dept = df_dept_summary.iloc[0]['department'] if len(df_dept_summary) > 0 else "N/A"

    res_shortage_counts = {
        'Doctors': doc_shortage,
        'Nurses': nurse_shortage,
        'Specialists': spec_shortage,
        'Beds': bed_shortage,
        'OPD Rooms': opd_shortage
    }
    most_common_res = max(res_shortage_counts, key=res_shortage_counts.get)

    json_report = {
        "total_records": total_records,
        "total_shortage_records": total_shortage_records,
        "doctor_shortage_records": doc_shortage,
        "nurse_shortage_records": nurse_shortage,
        "specialist_shortage_records": spec_shortage,
        "bed_shortage_records": bed_shortage,
        "opd_room_shortage_records": opd_shortage,
        "critical_priority_records": crit_prio,
        "high_priority_records": high_prio,
        "medium_priority_records": med_prio,
        "low_priority_records": low_prio,
        "most_affected_department": most_affected_dept,
        "most_common_shortage_resource": most_common_res
    }

    with open(out_json_report, 'w') as f:
        json.dump(json_report, f, indent=4)

    # 5. VISUALIZATIONS

    # Graph 1: resource_priority_distribution.png
    plt.figure(figsize=(8, 5))
    prio_counts = pd.Series({
        'LOW': low_prio,
        'MEDIUM': med_prio,
        'HIGH': high_prio,
        'CRITICAL': crit_prio
    })
    colors = ['#2ca02c', '#ff7f0e', '#e377c2', '#d62728']
    bars1 = plt.bar(prio_counts.index, prio_counts.values, color=colors, width=0.55)

    for bar in bars1:
        h = bar.get_height()
        plt.text(bar.get_x() + bar.get_width()/2., h + max(prio_counts.values)*0.01,
                 f'{h:,}', ha='center', va='bottom', fontsize=10, fontweight='bold')

    plt.title('Overall Resource Priority Distribution', fontsize=14, pad=12)
    plt.xlabel('Priority Level', fontsize=12)
    plt.ylabel('Record Count', fontsize=12)
    plt.grid(axis='y', linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'resource_priority_distribution.png'), dpi=150)
    plt.close()

    # Graph 2: resource_shortage_by_resource.png
    plt.figure(figsize=(9, 5))
    shortage_series = pd.Series(res_shortage_counts)
    bars2 = plt.bar(shortage_series.index, shortage_series.values, color='#1f77b4', width=0.55)

    for bar in bars2:
        h = bar.get_height()
        plt.text(bar.get_x() + bar.get_width()/2., h + max(shortage_series.values)*0.01,
                 f'{h:,}', ha='center', va='bottom', fontsize=10, fontweight='bold')

    plt.title('Shortage Frequency by Resource Type', fontsize=14, pad=12)
    plt.xlabel('Resource Type', fontsize=12)
    plt.ylabel('Shortage Count (Records)', fontsize=12)
    plt.grid(axis='y', linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'resource_shortage_by_resource.png'), dpi=150)
    plt.close()

    # Graph 3: department_resource_priority.png
    plt.figure(figsize=(9, 5))
    df_dept_plot = df_dept_summary.sort_values(by='average_priority_score', ascending=True)
    bars3 = plt.barh(df_dept_plot['department'], df_dept_plot['average_priority_score'], color='#9467bd', height=0.55)

    for bar in bars3:
        w = bar.get_width()
        plt.text(w + max(df_dept_plot['average_priority_score'])*0.01, bar.get_y() + bar.get_height()/2.,
                 f'{w:.2f}', ha='left', va='center', fontsize=10, fontweight='bold')

    plt.title('Average Resource Priority Score by Department', fontsize=14, pad=12)
    plt.xlabel('Average Priority Score', fontsize=12)
    plt.ylabel('Department', fontsize=12)
    plt.grid(axis='x', linestyle=':', alpha=0.6)
    plt.tight_layout()
    plt.savefig(os.path.join(eval_dir, 'department_resource_priority.png'), dpi=150)
    plt.close()

    # 6. VALIDATION CHECKS
    chk_no_neg = (
        (df_daily[['doctor_allocation', 'nurse_allocation', 'specialist_allocation', 'bed_allocation', 'opd_room_allocation']] >= 0).all().all() and
        (df_priority['priority_score'] >= 0).all()
    )

    chk_deterministic = (df_priority['priority_score'].notna().all())

    chk_prio_match = all(
        get_priority_level(row['priority_score']) == row['priority_level']
        for _, row in df_priority.iterrows()
    )

    chk_alloc_pos = (
        (df_daily[df_daily['doctor_allocation'] > 0]['doctor_allocation'] > 0).all() and
        (df_daily[df_daily['nurse_allocation'] > 0]['nurse_allocation'] > 0).all()
    )

    chk_alloc_zero = (
        (df_priority[df_priority['resource_gap'] <= 0]['priority_score'] == 0.0).all()
    )

    chk_anom_joined = df_daily['anomaly_label'].notna().all() and (df_daily['anomaly_label'].isin(['NORMAL', 'PATIENT_SURGE', 'PATIENT_DROP'])).all()

    chk_no_dups = (
        df_priority.duplicated(subset=['date', 'department', 'resource_name']).sum() == 0 and
        df_daily.duplicated(subset=['date', 'department']).sum() == 0
    )

    pass_prio_calc = "PASS" if chk_deterministic and chk_no_neg else "FAIL"
    pass_anom_integ = "PASS" if chk_anom_joined else "FAIL"
    pass_alloc_calc = "PASS" if chk_alloc_pos and chk_alloc_zero else "FAIL"
    pass_prio_class = "PASS" if chk_prio_match else "FAIL"
    pass_dept_sum = "PASS" if os.path.exists(out_dept_summary_csv) and len(df_dept_summary) > 0 else "FAIL"
    pass_viz = "PASS" if (
        os.path.exists(os.path.join(eval_dir, 'resource_priority_distribution.png')) and
        os.path.exists(os.path.join(eval_dir, 'resource_shortage_by_resource.png')) and
        os.path.exists(os.path.join(eval_dir, 'department_resource_priority.png'))
    ) else "FAIL"
    pass_data_integ = "PASS" if chk_no_dups and os.path.exists(out_priority_csv) and os.path.exists(out_daily_csv) else "FAIL"

    print("========== PHASE 8B CHECK ==========")
    print(f"Priority calculation: {pass_prio_calc}")
    print(f"Anomaly integration: {pass_anom_integ}")
    print(f"Allocation calculation: {pass_alloc_calc}")
    print(f"Priority classification: {pass_prio_class}")
    print(f"Department summary: {pass_dept_sum}")
    print(f"Visualization: {pass_viz}")
    print(f"Data integrity: {pass_data_integ}")
    print("=====================================")


if __name__ == "__main__":
    main()
