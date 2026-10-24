"""
Phase 8A: Core Resource Demand Calculation Module for MediPredict

This script:
1. Loads configurable planning ratios from ml-service/resource_optimization/resource_rules.json.
2. Reads predicted patient demand from ml-service/predictions/xgboost_test_predictions.csv.
3. Joins with available resource data from ml-service/processed/processed_dataset.csv.
4. Calculates required resources (CEILING of predicted_patient_count / ratio).
5. Calculates resource gaps (required - available) and statuses (SHORTAGE, ADEQUATE, SURPLUS).
6. Determines overall resource status and rule-based resource recommendations.
7. Saves detailed results to ml-service/predictions/resource_requirements.csv.
8. Saves evaluation summary to ml-service/evaluation/resource_summary.json.
9. Runs 6 validation checks and prints the Phase 8A check result.
"""

import os
import json
import math
import pandas as pd
import numpy as np


def main():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    rules_path = os.path.join(base_dir, 'resource_optimization', 'resource_rules.json')
    preds_path = os.path.join(base_dir, 'predictions', 'xgboost_test_predictions.csv')
    processed_path = os.path.join(base_dir, 'processed', 'processed_dataset.csv')
    out_csv_path = os.path.join(base_dir, 'predictions', 'resource_requirements.csv')
    out_json_path = os.path.join(base_dir, 'evaluation', 'resource_summary.json')

    # Load planning ratios from configuration file
    if not os.path.exists(rules_path):
        raise FileNotFoundError(f"Configuration file not found at {rules_path}")

    with open(rules_path, 'r') as f:
        rules = json.load(f)

    doctor_ratio = rules.get('doctor_ratio', 25)
    nurse_ratio = rules.get('nurse_ratio', 10)
    specialist_ratio = rules.get('specialist_ratio', 50)
    bed_ratio = rules.get('bed_ratio', 8)
    opd_room_ratio = rules.get('opd_room_ratio', 30)

    # Load input prediction data and processed dataset
    if not os.path.exists(preds_path):
        raise FileNotFoundError(f"Predictions dataset not found at {preds_path}")
    if not os.path.exists(processed_path):
        raise FileNotFoundError(f"Processed dataset not found at {processed_path}")

    df_preds = pd.read_csv(preds_path)
    df_processed = pd.read_csv(processed_path)

    # Select resource availability columns from processed dataset
    avail_cols = [
        'date', 'department',
        'doctors_available', 'nurses_available', 'specialists_available',
        'beds_available', 'opd_rooms_available'
    ]
    df_avail = df_processed[avail_cols].drop_duplicates(subset=['date', 'department'])

    # Merge predictions with available resource counts
    df = pd.merge(df_preds, df_avail, on=['date', 'department'], how='left')

    # Data structures for output
    req_doctors_list = []
    req_nurses_list = []
    req_specialists_list = []
    req_beds_list = []
    req_opd_rooms_list = []

    doc_gap_list = []
    nurse_gap_list = []
    spec_gap_list = []
    bed_gap_list = []
    opd_gap_list = []

    doc_status_list = []
    nurse_status_list = []
    spec_status_list = []
    bed_status_list = []
    opd_status_list = []

    overall_status_list = []
    recommendation_list = []

    for _, row in df.iterrows():
        pred_patients = row['predicted_patient_count']

        # CEILING calculations for integer required resource counts
        req_doctors = int(math.ceil(pred_patients / doctor_ratio))
        req_nurses = int(math.ceil(pred_patients / nurse_ratio))
        req_specialists = int(math.ceil(pred_patients / specialist_ratio))
        req_beds = int(math.ceil(pred_patients / bed_ratio))
        req_opd_rooms = int(math.ceil(pred_patients / opd_room_ratio))

        req_doctors_list.append(req_doctors)
        req_nurses_list.append(req_nurses)
        req_specialists_list.append(req_specialists)
        req_beds_list.append(req_beds)
        req_opd_rooms_list.append(req_opd_rooms)

        # Gap calculations (required - available)
        doc_avail = int(row['doctors_available'])
        nurse_avail = int(row['nurses_available'])
        spec_avail = int(row['specialists_available'])
        bed_avail = int(row['beds_available'])
        opd_avail = int(row['opd_rooms_available'])

        doc_gap = req_doctors - doc_avail
        nurse_gap = req_nurses - nurse_avail
        spec_gap = req_specialists - spec_avail
        bed_gap = req_beds - bed_avail
        opd_gap = req_opd_rooms - opd_avail

        doc_gap_list.append(doc_gap)
        nurse_gap_list.append(nurse_gap)
        spec_gap_list.append(spec_gap)
        bed_gap_list.append(bed_gap)
        opd_gap_list.append(opd_gap)

        # Status calculations
        def get_status(gap):
            if gap > 0:
                return 'SHORTAGE'
            elif gap == 0:
                return 'ADEQUATE'
            else:
                return 'SURPLUS'

        doc_status = get_status(doc_gap)
        nurse_status = get_status(nurse_gap)
        spec_status = get_status(spec_gap)
        bed_status = get_status(bed_gap)
        opd_status = get_status(opd_gap)

        doc_status_list.append(doc_status)
        nurse_status_list.append(nurse_status)
        spec_status_list.append(spec_status)
        bed_status_list.append(bed_status)
        opd_status_list.append(opd_status)

        # Overall Status calculation
        statuses = [doc_status, nurse_status, spec_status, bed_status, opd_status]
        if 'SHORTAGE' in statuses:
            overall_status = 'RESOURCE_SHORTAGE'
        elif all(s == 'ADEQUATE' for s in statuses):
            overall_status = 'RESOURCE_ADEQUATE'
        else:
            overall_status = 'RESOURCE_SURPLUS'

        overall_status_list.append(overall_status)

        # Recommendation calculation
        shortages = []
        if doc_status == 'SHORTAGE':
            shortages.append('doctors')
        if nurse_status == 'SHORTAGE':
            shortages.append('nurses')
        if spec_status == 'SHORTAGE':
            shortages.append('specialists')
        if bed_status == 'SHORTAGE':
            shortages.append('beds')
        if opd_status == 'SHORTAGE':
            shortages.append('opd_rooms')

        if len(shortages) == 0:
            rec = "Current available resources are sufficient for the predicted demand."
        elif len(shortages) == 1:
            res_name = shortages[0]
            if res_name == 'doctors':
                rec = "Additional doctors may be required."
            elif res_name == 'nurses':
                rec = "Additional nurses may be required."
            elif res_name == 'specialists':
                rec = "Additional specialists may be required."
            elif res_name == 'beds':
                rec = "Additional bed capacity may be required."
            elif res_name == 'opd_rooms':
                rec = "Additional OPD rooms may be required."
        else:
            rec = "Multiple resources may require additional allocation."

        recommendation_list.append(rec)

    # Add calculated columns to dataframe
    df['required_doctors'] = req_doctors_list
    df['doctor_gap'] = doc_gap_list
    df['doctor_status'] = doc_status_list

    df['required_nurses'] = req_nurses_list
    df['nurse_gap'] = nurse_gap_list
    df['nurse_status'] = nurse_status_list

    df['required_specialists'] = req_specialists_list
    df['specialist_gap'] = spec_gap_list
    df['specialist_status'] = spec_status_list

    df['required_beds'] = req_beds_list
    df['bed_gap'] = bed_gap_list
    df['bed_status'] = bed_status_list

    df['required_opd_rooms'] = req_opd_rooms_list
    df['opd_room_gap'] = opd_gap_list
    df['opd_room_status'] = opd_status_list

    df['overall_resource_status'] = overall_status_list
    df['resource_recommendation'] = recommendation_list

    # Ensure output columns in exact order specified
    output_columns = [
        'date',
        'department',
        'predicted_patient_count',
        'doctors_available',
        'required_doctors',
        'doctor_gap',
        'doctor_status',
        'nurses_available',
        'required_nurses',
        'nurse_gap',
        'nurse_status',
        'specialists_available',
        'required_specialists',
        'specialist_gap',
        'specialist_status',
        'beds_available',
        'required_beds',
        'bed_gap',
        'bed_status',
        'opd_rooms_available',
        'required_opd_rooms',
        'opd_room_gap',
        'opd_room_status',
        'overall_resource_status',
        'resource_recommendation'
    ]

    df_out = df[output_columns]

    os.makedirs(os.path.dirname(out_csv_path), exist_ok=True)
    df_out.to_csv(out_csv_path, index=False)

    # Calculate summary metrics
    total_records = int(len(df_out))
    records_with_doctor_shortage = int((df_out['doctor_status'] == 'SHORTAGE').sum())
    records_with_nurse_shortage = int((df_out['nurse_status'] == 'SHORTAGE').sum())
    records_with_specialist_shortage = int((df_out['specialist_status'] == 'SHORTAGE').sum())
    records_with_bed_shortage = int((df_out['bed_status'] == 'SHORTAGE').sum())
    records_with_opd_room_shortage = int((df_out['opd_room_status'] == 'SHORTAGE').sum())
    records_with_any_shortage = int((df_out['overall_resource_status'] == 'RESOURCE_SHORTAGE').sum())

    doc_shortage_pct = round((records_with_doctor_shortage / total_records) * 100, 2) if total_records > 0 else 0.0
    nurse_shortage_pct = round((records_with_nurse_shortage / total_records) * 100, 2) if total_records > 0 else 0.0
    spec_shortage_pct = round((records_with_specialist_shortage / total_records) * 100, 2) if total_records > 0 else 0.0
    bed_shortage_pct = round((records_with_bed_shortage / total_records) * 100, 2) if total_records > 0 else 0.0
    opd_shortage_pct = round((records_with_opd_room_shortage / total_records) * 100, 2) if total_records > 0 else 0.0

    summary_data = {
        "total_records": total_records,
        "records_with_doctor_shortage": records_with_doctor_shortage,
        "records_with_nurse_shortage": records_with_nurse_shortage,
        "records_with_specialist_shortage": records_with_specialist_shortage,
        "records_with_bed_shortage": records_with_bed_shortage,
        "records_with_opd_room_shortage": records_with_opd_room_shortage,
        "records_with_any_shortage": records_with_any_shortage,
        "doctor_shortage_percentage": doc_shortage_pct,
        "nurse_shortage_percentage": nurse_shortage_pct,
        "specialist_shortage_percentage": spec_shortage_pct,
        "bed_shortage_percentage": bed_shortage_pct,
        "opd_room_shortage_percentage": opd_shortage_pct
    }

    os.makedirs(os.path.dirname(out_json_path), exist_ok=True)
    with open(out_json_path, 'w') as f:
        json.dump(summary_data, f, indent=4)

    # Validations
    chk_res_calc = (
        len(df_out) == len(df_preds) and
        (df_out[['required_doctors', 'required_nurses', 'required_specialists', 'required_beds', 'required_opd_rooms']] >= 0).all().all() and
        all(df_out[col].dtype == np.int64 or df_out[col].dtype == int for col in ['required_doctors', 'required_nurses', 'required_specialists', 'required_beds', 'required_opd_rooms'])
    )

    chk_gap_calc = (
        (df_out['doctor_gap'] == df_out['required_doctors'] - df_out['doctors_available']).all() and
        (df_out['nurse_gap'] == df_out['required_nurses'] - df_out['nurses_available']).all() and
        (df_out['specialist_gap'] == df_out['required_specialists'] - df_out['specialists_available']).all() and
        (df_out['bed_gap'] == df_out['required_beds'] - df_out['beds_available']).all() and
        (df_out['opd_room_gap'] == df_out['required_opd_rooms'] - df_out['opd_rooms_available']).all()
    )

    chk_status_calc = (
        ((df_out['doctor_gap'] > 0) == (df_out['doctor_status'] == 'SHORTAGE')).all() and
        ((df_out['nurse_gap'] > 0) == (df_out['nurse_status'] == 'SHORTAGE')).all() and
        ((df_out['specialist_gap'] > 0) == (df_out['specialist_status'] == 'SHORTAGE')).all() and
        ((df_out['bed_gap'] > 0) == (df_out['bed_status'] == 'SHORTAGE')).all() and
        ((df_out['opd_room_gap'] > 0) == (df_out['opd_room_status'] == 'SHORTAGE')).all()
    )

    chk_rec_gen = df_out['resource_recommendation'].notna().all() and (df_out['resource_recommendation'].str.len() > 0).all()
    chk_summary_gen = os.path.exists(out_json_path) and os.path.getsize(out_json_path) > 0
    chk_data_integrity = os.path.exists(out_csv_path) and len(df_out) == len(df_preds) and df_out.duplicated(subset=['date', 'department']).sum() == 0

    pass_res = "PASS" if chk_res_calc else "FAIL"
    pass_gap = "PASS" if chk_gap_calc else "FAIL"
    pass_status = "PASS" if chk_status_calc else "FAIL"
    pass_rec = "PASS" if chk_rec_gen else "FAIL"
    pass_sum = "PASS" if chk_summary_gen else "FAIL"
    pass_data = "PASS" if chk_data_integrity else "FAIL"

    print("========== PHASE 8A CHECK ==========")
    print(f"Resource calculation: {pass_res}")
    print(f"Resource gap calculation: {pass_gap}")
    print(f"Status calculation: {pass_status}")
    print(f"Recommendation generation: {pass_rec}")
    print(f"Summary generation: {pass_sum}")
    print(f"Data integrity: {pass_data}")
    print("====================================")


if __name__ == "__main__":
    main()
