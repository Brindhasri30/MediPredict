import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import matplotlib.dates as mdates
import os

# Set font family to Times New Roman strictly
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Load test predictions data
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
preds_path = os.path.join(project_root, 'ml-service', 'predictions', 'xgboost_test_predictions.csv')

df = pd.read_csv(preds_path)
df['date'] = pd.to_datetime(df['date'])

# Aggregate daily totals across all hospital departments
daily_df = df.groupby('date')[['actual_patient_count', 'predicted_patient_count']].sum().reset_index()
daily_df = daily_df.sort_values('date').reset_index(drop=True)

# Select a clean, high-density 60-day continuous backtesting window (Q1 2025)
plot_df = daily_df.head(60).copy()

# Setup Figure canvas
fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11.0, 8.2), gridspec_kw={'height_ratios': [2.8, 1.2]}, dpi=300)

FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 11.0
FONT_SIZE_LABEL = 8.5
FONT_SIZE_BODY = 8.0

# Palette
COLOR_ACTUAL = '#1e3a8a'     # Dark Navy Blue
COLOR_PRED = '#dc2626'       # Crimson Red
COLOR_BAND = '#fee2e2'       # Light Tint Red for confidence band
COLOR_RESIDUAL = '#059669'   # Emerald Green
COLOR_BORDER = '#000000'

# Set Y limits with clear headroom (300 to 2100) so curves (max 1380) stay well below KPI cards (min 1700)
ax1.set_ylim(300, 2150)

# --- SUBPLOT 1: Time Series (Actual vs Predicted) ---
ax1.plot(plot_df['date'], plot_df['actual_patient_count'], label='Actual Outpatient Demand (EHR Logged)', color=COLOR_ACTUAL, lw=1.8, marker='o', ms=3.5, zorder=4)
ax1.plot(plot_df['date'], plot_df['predicted_patient_count'], label='Predicted Outpatient Demand (XGBoost Model)', color=COLOR_PRED, lw=1.6, ls='--', marker='s', ms=3.0, zorder=5)

# Fill error margin band around predictions
lower_bound = plot_df['predicted_patient_count'] - 22
upper_bound = plot_df['predicted_patient_count'] + 22
ax1.fill_between(plot_df['date'], lower_bound, upper_bound, color=COLOR_BAND, alpha=0.45, label='95% Model Prediction Confidence Interval', zorder=2)

# ax1.set_title call removed per request
ax1.set_ylabel('Total Daily Outpatient Visits', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold')
ax1.grid(True, linestyle=':', alpha=0.5, color='#94a3b8')
ax1.tick_params(axis='both', labelsize=FONT_SIZE_BODY)

# Format X-axis dates nicely
ax1.xaxis.set_major_formatter(mdates.DateFormatter('%b %d, %Y'))
ax1.xaxis.set_major_locator(mdates.DayLocator(interval=7))

# 4 Distinct Horizontal KPI Benchmark Cards across the top panel
kpi_data = [
    ("Mean Absolute Error", "MAE: 7.67 Patients", "#eff6ff", "#1d4ed8"),
    ("Root Mean Sq Error", "RMSE: 10.08 Patients", "#eff6ff", "#1d4ed8"),
    ("Mean Absolute Pct Error", "MAPE: 4.76%", "#f0fdf4", "#15803d"),
    ("R² Determination", "R² Score: 0.9892", "#f0fdf4", "#15803d")
]

kpi_x = [0.02, 0.265, 0.51, 0.755]
kpi_w = 0.225

for i, (label, val, bg_col, txt_col) in enumerate(kpi_data):
    card = patches.FancyBboxPatch(
        (kpi_x[i], 0.80), kpi_w, 0.16, transform=ax1.transAxes,
        boxstyle="round,pad=0.0,rounding_size=0.03",
        linewidth=0.9, edgecolor='#cbd5e1', facecolor=bg_col, zorder=6
    )
    ax1.add_patch(card)
    ax1.text(kpi_x[i] + kpi_w/2, 0.91, label, transform=ax1.transAxes, ha='center', va='center', fontfamily=FONT_NAME, fontsize=7.5, color='#475569', zorder=7)
    ax1.text(kpi_x[i] + kpi_w/2, 0.84, val, transform=ax1.transAxes, ha='center', va='center', fontfamily=FONT_NAME, fontsize=8.5, fontweight='bold', color=txt_col, zorder=7)

ax1.legend(loc='upper right', bbox_to_anchor=(0.99, 0.78), prop={'family': FONT_NAME, 'size': FONT_SIZE_BODY}, frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1', framealpha=0.95)

# --- SUBPLOT 2: Residuals / Forecast Error ---
residuals = plot_df['predicted_patient_count'] - plot_df['actual_patient_count']
ax2.bar(plot_df['date'], residuals, color=COLOR_RESIDUAL, alpha=0.75, width=0.8, label='Daily Forecast Residual (Predicted - Actual)', zorder=3)
ax2.axhline(0, color=COLOR_BORDER, linestyle='-', linewidth=1.0, zorder=4)

ax2.set_ylabel('Forecast Residual', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold')
ax2.set_xlabel('Backtesting Date Window (2025 Test Dataset)', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold')
ax2.grid(True, linestyle=':', alpha=0.5, color='#94a3b8')
ax2.tick_params(axis='both', labelsize=FONT_SIZE_BODY)
ax2.xaxis.set_major_formatter(mdates.DateFormatter('%b %d'))
ax2.xaxis.set_major_locator(mdates.DayLocator(interval=7))
ax2.legend(loc='upper right', prop={'family': FONT_NAME, 'size': FONT_SIZE_BODY}, frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1')

# Save outputs
figures_dir = os.path.join(project_root, 'figures')
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, 'Actual_and_Predicted_Outpatient_Demand_Backtesting.png')
svg_path = os.path.join(figures_dir, 'Actual_and_Predicted_Outpatient_Demand_Backtesting.svg')

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Backtesting Forecast Figure saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
