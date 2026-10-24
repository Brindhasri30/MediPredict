"""
MediPredict - Dataset Validation Script
========================================
Validates the hospital outpatient dataset WITHOUT modifying any data.

Usage (run from the repository root):
    python ml-service/data/validate_dataset.py

Or from inside ml-service/:
    python data/validate_dataset.py

Expected CSV location:
    dataset/MediPredict_hospital_outpatient_dataset.csv
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pandas as pd
import numpy as np

# ─────────────────────────────────────────────
# Resolve paths relative to repository root
# ─────────────────────────────────────────────
SCRIPT_DIR = Path(__file__).resolve().parent          # ml-service/data/
REPO_ROOT   = SCRIPT_DIR.parent.parent                # MediPredict/
CSV_PATH    = REPO_ROOT / "dataset" / "MediPredict_hospital_outpatient_dataset.csv"

# ─────────────────────────────────────────────
# Schema definition
# ─────────────────────────────────────────────
EXPECTED_COLUMNS: list[str] = [
    "date",
    "department",
    "patient_count",
    "doctors_available",
    "nurses_available",
    "specialists_available",
    "beds_available",
    "opd_rooms_available",
    "temperature_c",
    "humidity",
    "rainfall_mm",
    "aqi",
    "pm25",
    "pm10",
    "holiday",
    "weekday",
    "month",
    "year",
]

NUMERIC_COLUMNS: list[str] = [
    "patient_count",
    "doctors_available",
    "nurses_available",
    "specialists_available",
    "beds_available",
    "opd_rooms_available",
    "temperature_c",
    "humidity",
    "rainfall_mm",
    "aqi",
    "pm25",
    "pm10",
    "holiday",
    "weekday",
    "month",
    "year",
]

RESOURCE_COLUMNS: list[str] = [
    "doctors_available",
    "nurses_available",
    "specialists_available",
    "beds_available",
    "opd_rooms_available",
]

DATE_COLUMN      = "date"
DATE_FORMAT      = "%Y-%m-%d"
DEPARTMENT_COL   = "department"
PATIENT_COL      = "patient_count"


# ══════════════════════════════════════════════════════════════════════════════
# Helpers
# ══════════════════════════════════════════════════════════════════════════════

def _sep(char: str = "-", width: int = 70) -> str:
    return char * width


def _header(title: str) -> None:
    print(f"\n{_sep('=')}")
    print(f"  {title}")
    print(_sep('='))


def _section(title: str) -> None:
    print(f"\n{_sep()}")
    print(f"  {title}")
    print(_sep())


def _ok(msg: str) -> str:
    return f"  [PASS]  {msg}"


def _warn(msg: str) -> str:
    return f"  [WARN]  {msg}"


def _fail(msg: str) -> str:
    return f"  [FAIL]  {msg}"


def _info(msg: str) -> str:
    return f"  [INFO]  {msg}"


# ══════════════════════════════════════════════════════════════════════════════
# Validation functions — each returns a dict appended to the report
# ══════════════════════════════════════════════════════════════════════════════

def check_file_exists(path: Path) -> dict:
    """Check that the CSV file exists and is readable."""
    _section("1 · File Existence")
    if path.exists():
        size_kb = path.stat().st_size / 1024
        print(_ok(f"File found: {path}"))
        print(_info(f"File size : {size_kb:,.1f} KB"))
        return {"file_exists": True}
    else:
        print(_fail(f"File NOT found: {path}"))
        print("       Please place the CSV at the expected path and re-run.")
        sys.exit(1)


def load_dataset(path: Path) -> pd.DataFrame:
    """Load CSV into a DataFrame."""
    _section("2 · Loading Dataset")
    df = pd.read_csv(path)
    print(_ok(f"Dataset loaded successfully."))
    return df


def check_shape(df: pd.DataFrame) -> dict:
    """Report row and column counts."""
    _section("3 · Shape (Rows × Columns)")
    rows, cols = df.shape
    print(_info(f"Rows    : {rows:,}"))
    print(_info(f"Columns : {cols}"))
    return {"rows": rows, "columns": cols}


def check_column_names(df: pd.DataFrame) -> dict:
    """Check for missing or unexpected columns."""
    _section("4 · Column Names")

    actual_cols   = list(df.columns)
    expected_set  = set(EXPECTED_COLUMNS)
    actual_set    = set(actual_cols)

    missing       = sorted(expected_set - actual_set)
    unexpected    = sorted(actual_set   - expected_set)

    print(_info(f"All columns ({len(actual_cols)}):"))
    for i, col in enumerate(actual_cols, 1):
        marker = "✅" if col in expected_set else "⚠️ "
        print(f"       {i:>2}. {marker} {col}")

    issues = 0
    if missing:
        issues += len(missing)
        for col in missing:
            print(_fail(f"Missing expected column  : '{col}'"))
    if unexpected:
        issues += len(unexpected)
        for col in unexpected:
            print(_warn(f"Unexpected column found  : '{col}'"))
    if not missing and not unexpected:
        print(_ok("All expected columns present — no unexpected columns."))

    return {
        "columns_ok": issues == 0,
        "missing_columns": missing,
        "unexpected_columns": unexpected,
    }


def check_missing_values(df: pd.DataFrame) -> dict:
    """Report missing (NaN) values per column."""
    _section("5 · Missing Values")
    missing = df.isnull().sum()
    total_missing = int(missing.sum())

    if total_missing == 0:
        print(_ok("No missing values found across all columns."))
    else:
        print(_warn(f"Total missing cells : {total_missing:,}"))
        affected = missing[missing > 0]
        for col, count in affected.items():
            pct = count / len(df) * 100
            print(_fail(f"  Column '{col}': {count:,} missing ({pct:.2f}%)"))

    return {"total_missing": total_missing, "missing_per_column": missing.to_dict()}


def check_duplicate_rows(df: pd.DataFrame) -> dict:
    """Detect exact duplicate rows."""
    _section("6 · Duplicate Rows")
    n_dups = int(df.duplicated().sum())
    if n_dups == 0:
        print(_ok("No duplicate rows found."))
    else:
        print(_fail(f"{n_dups:,} duplicate row(s) detected."))
        print(_info("Sample duplicates (first 5):"))
        dups = df[df.duplicated(keep=False)]
        print(dups.head(5).to_string(index=True))

    return {"duplicate_rows": n_dups}


def check_invalid_numeric_values(df: pd.DataFrame) -> dict:
    """Coerce numeric columns and report non-numeric cells."""
    _section("7 · Invalid Numeric Values")
    issues: dict[str, int] = {}

    for col in NUMERIC_COLUMNS:
        if col not in df.columns:
            continue
        coerced = pd.to_numeric(df[col], errors="coerce")
        bad = int(coerced.isna().sum() - df[col].isna().sum())
        if bad > 0:
            issues[col] = bad
            print(_fail(f"Column '{col}': {bad} non-numeric value(s)"))
        else:
            print(_ok(f"Column '{col}': all values numeric."))

    if not issues:
        print()
        print(_ok("All numeric columns contain valid numeric data."))

    return {"invalid_numeric": issues}


def check_invalid_dates(df: pd.DataFrame) -> dict:
    """Parse the date column and report unparseable entries."""
    _section("8 · Date Validity")
    if DATE_COLUMN not in df.columns:
        print(_warn(f"Date column '{DATE_COLUMN}' not found — skipping."))
        return {"invalid_dates": -1}

    parsed = pd.to_datetime(df[DATE_COLUMN], format=DATE_FORMAT, errors="coerce")
    bad    = int(parsed.isna().sum() - df[DATE_COLUMN].isna().sum())

    if bad == 0:
        print(_ok(f"All dates in '{DATE_COLUMN}' are valid ({DATE_FORMAT} format)."))
    else:
        print(_fail(f"{bad} invalid date(s) found in '{DATE_COLUMN}'."))
        bad_mask = parsed.isna() & df[DATE_COLUMN].notna()
        print(_info("Sample invalid date values:"))
        print(df.loc[bad_mask, DATE_COLUMN].head(10).to_string())

    return {"invalid_dates": bad, "date_column": DATE_COLUMN}


def check_date_range(df: pd.DataFrame) -> dict:
    """Display min and max dates."""
    _section("9 · Date Range (Min / Max)")
    if DATE_COLUMN not in df.columns:
        print(_warn("Date column not found — skipping."))
        return {}

    parsed = pd.to_datetime(df[DATE_COLUMN], errors="coerce")
    min_date = parsed.min()
    max_date = parsed.max()

    print(_info(f"Earliest date : {min_date.date()}"))
    print(_info(f"Latest date   : {max_date.date()}"))
    span = (max_date - min_date).days
    print(_info(f"Total span    : {span:,} days  (~{span / 365.25:.1f} years)"))

    return {"min_date": str(min_date.date()), "max_date": str(max_date.date()), "span_days": span}


def check_departments(df: pd.DataFrame) -> dict:
    """List all unique department names."""
    _section("10 · Unique Department Names")
    if DEPARTMENT_COL not in df.columns:
        print(_warn("Department column not found — skipping."))
        return {}

    depts = sorted(df[DEPARTMENT_COL].dropna().unique())
    print(_info(f"Unique departments ({len(depts)}):"))
    for i, dept in enumerate(depts, 1):
        print(f"       {i:>2}. {dept}")

    return {"unique_departments": depts, "department_count": len(depts)}


def check_patient_count_stats(df: pd.DataFrame) -> dict:
    """Display min, max, mean, median of patient_count."""
    _section("11 · Patient Count Statistics")
    if PATIENT_COL not in df.columns:
        print(_warn(f"Column '{PATIENT_COL}' not found — skipping."))
        return {}

    series = pd.to_numeric(df[PATIENT_COL], errors="coerce").dropna()
    stats = {
        "min"    : float(series.min()),
        "max"    : float(series.max()),
        "mean"   : float(series.mean()),
        "median" : float(series.median()),
        "std"    : float(series.std()),
    }

    print(_info(f"Minimum  : {stats['min']:>10,.0f}"))
    print(_info(f"Maximum  : {stats['max']:>10,.0f}"))
    print(_info(f"Mean     : {stats['mean']:>10,.2f}"))
    print(_info(f"Median   : {stats['median']:>10,.1f}"))
    print(_info(f"Std Dev  : {stats['std']:>10,.2f}"))

    return {"patient_count_stats": stats}


def check_negative_patient_count(df: pd.DataFrame) -> dict:
    """Flag rows where patient_count is negative."""
    _section("12 · Negative Patient Count")
    if PATIENT_COL not in df.columns:
        print(_warn(f"Column '{PATIENT_COL}' not found — skipping."))
        return {}

    series  = pd.to_numeric(df[PATIENT_COL], errors="coerce")
    neg_idx = df.index[series < 0].tolist()
    count   = len(neg_idx)

    if count == 0:
        print(_ok(f"No negative values in '{PATIENT_COL}'."))
    else:
        print(_fail(f"{count} row(s) have negative '{PATIENT_COL}'."))
        print(_info("Sample rows:"))
        print(df.loc[neg_idx[:10], [DATE_COLUMN, DEPARTMENT_COL, PATIENT_COL]].to_string())

    return {"negative_patient_count": count, "negative_patient_row_indices": neg_idx[:20]}


def check_negative_resource_columns(df: pd.DataFrame) -> dict:
    """Flag rows where any resource column contains a negative value."""
    _section("13 · Negative Values in Resource Columns")
    report: dict[str, int] = {}
    any_issue = False

    for col in RESOURCE_COLUMNS:
        if col not in df.columns:
            print(_warn(f"Column '{col}' not found — skipping."))
            continue

        series  = pd.to_numeric(df[col], errors="coerce")
        neg_cnt = int((series < 0).sum())
        report[col] = neg_cnt

        if neg_cnt == 0:
            print(_ok(f"'{col}': no negative values."))
        else:
            any_issue = True
            print(_fail(f"'{col}': {neg_cnt:,} negative value(s) detected."))
            neg_rows = df[series < 0][[DATE_COLUMN, DEPARTMENT_COL, col]].head(5)
            print(neg_rows.to_string(index=True))

    if not any_issue:
        print()
        print(_ok("All resource columns are free of negative values."))

    return {"negative_resource_counts": report}


# ══════════════════════════════════════════════════════════════════════════════
# Summary report
# ══════════════════════════════════════════════════════════════════════════════

def print_summary(results: dict) -> None:
    """Print a final pass/fail validation summary."""
    _header("VALIDATION SUMMARY")

    checks = [
        ("File exists",                results.get("file_exists", False)),
        ("All expected columns present",results.get("columns_ok", False)),
        ("No missing values",          results.get("total_missing", -1) == 0),
        ("No duplicate rows",          results.get("duplicate_rows", -1) == 0),
        ("No invalid numeric values",  results.get("invalid_numeric", {}) == {}),
        ("No invalid dates",           results.get("invalid_dates", -1) == 0),
        ("No negative patient_count",  results.get("negative_patient_count", -1) == 0),
        ("No negative resource values",all(
            v == 0 for v in results.get("negative_resource_counts", {}).values()
        )),
    ]

    passed = sum(1 for _, ok in checks if ok)
    total  = len(checks)

    for label, ok in checks:
        status = "PASS" if ok else "FAIL"
        marker = "[OK]" if ok else "[!!]"
        print(f"  {marker} {status:4}  {label}")

    print()
    print(_sep("-"))
    overall = "ALL CHECKS PASSED" if passed == total else f"{passed}/{total} CHECKS PASSED"
    print(f"  RESULT : {overall}")
    print(_sep("-"))

    # Quick stats recap
    shape = results.get("rows"), results.get("columns")
    if shape[0]:
        print(f"\n  Dataset   : {shape[0]:,} rows x {shape[1]} columns")
    date_info = results.get("min_date"), results.get("max_date")
    if date_info[0]:
        print(f"  Date span : {date_info[0]}  ->  {date_info[1]}")
    depts = results.get("department_count")
    if depts:
        print(f"  Depts     : {depts} unique departments")
    stats = results.get("patient_count_stats", {})
    if stats:
        print(f"  Patients  : min={stats['min']:.0f}  max={stats['max']:.0f}"
              f"  mean={stats['mean']:.1f}  median={stats['median']:.1f}")

    print(_sep('='))
    print()


# ------------------------------------------------------------------------------
# Main
# ------------------------------------------------------------------------------

def main() -> None:
    # Force UTF-8 output on Windows terminals that default to cp1252
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")

    _header("MediPredict - Dataset Validation Report")
    print(f"  CSV : {CSV_PATH}")

    results: dict = {}

    # 1. File exists
    results.update(check_file_exists(CSV_PATH))

    # 2. Load
    df = load_dataset(CSV_PATH)

    # 3. Shape
    results.update(check_shape(df))

    # 4. Columns
    results.update(check_column_names(df))

    # 5. Missing values
    results.update(check_missing_values(df))

    # 6. Duplicates
    results.update(check_duplicate_rows(df))

    # 7. Invalid numerics
    results.update(check_invalid_numeric_values(df))

    # 8. Invalid dates
    results.update(check_invalid_dates(df))

    # 9. Date range
    results.update(check_date_range(df))

    # 10. Departments
    results.update(check_departments(df))

    # 11. Patient count stats
    results.update(check_patient_count_stats(df))

    # 12. Negative patient count
    results.update(check_negative_patient_count(df))

    # 13. Negative resource columns
    results.update(check_negative_resource_columns(df))

    # Final summary
    print_summary(results)


if __name__ == "__main__":
    main()
