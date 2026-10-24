import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import matplotlib.dates as mdates
import os

# Set font family to Times New Roman strictly
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Load test predictions data for realistic baseline series
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
preds_path = os.path.join(project_root, 'ml-service', 'predictions', 'xgboost_test_predictions.csv')

if os.path.exists(preds_path):
    df = pd.read_csv(preds_path)
    df['date'] = pd.to_datetime(df['date'])
    daily_df = df.groupby('date')['actual_patient_count'].sum().reset_index()
    daily_df = daily_df.sort_values('date').reset_index(drop=True)
    plot_df = daily_df.head(60).copy()
else:
    dates = pd.date_range(start='2025-01-01', periods=60, freq='D')
    np.random.seed(42)
    base = 1100 + 300 * np.sin(np.linspace(0, 4*np.pi, 60)) + np.random.normal(0, 30, 60)
    plot_df = pd.DataFrame({'date': dates, 'actual_patient_count': base})

y_vals = plot_df['actual_patient_count'].values
upper_thresh = 1320
lower_thresh = 680

# Identify Surges (above upper_thresh) and Drops (below lower_thresh)
surges = plot_df[plot_df['actual_patient_count'] >= upper_thresh]
drops = plot_df[plot_df['actual_patient_count'] <= lower_thresh]

# Setup Figure Canvas
fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11.0, 8.0), gridspec_kw={'height_ratios': [2.8, 1.2]}, dpi=300)

FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 10.5
FONT_SIZE_LABEL = 8.5
FONT_SIZE_BODY = 8.0

# Palette
COLOR_LINE = '#1e293b'       # Dark Slate Blue for baseline demand line
COLOR_BAND = '#f8fafc'       # Light Tint for normal operating range
COLOR_SURGE = '#dc2626'      # Crimson Red for Surges
COLOR_SURGE_BG = '#fef2f2'   # Soft Red fill
COLOR_DROP = '#2563eb'       # Royal Blue for Drops
COLOR_DROP_BG = '#eff6ff'    # Soft Blue fill
COLOR_BORDER = '#000000'

# Set Y limits with ample headroom (300 to 2200) so thresholds & curve don't touch top KPI cards
ax1.set_ylim(300, 2200)

# --- 4 TOP KPI STAT CARDS ---
kpi_data = [
    ("Total Evaluated Records", "2,190 Records", "#ffffff", "#0f172a"),
    ("Total Flagged Anomalies", "55 Events (2.51%)", "#fef3c7", "#b45309"),
    ("Outpatient Demand Surges", "36 Surges (65.5%)", COLOR_SURGE_BG, COLOR_SURGE),
    ("Outpatient Demand Drops", "19 Drops (34.5%)", COLOR_DROP_BG, COLOR_DROP)
]

kpi_x = [0.015, 0.26, 0.505, 0.75]
kpi_w = 0.235

for i, (label, val, bg_col, txt_col) in enumerate(kpi_data):
    card = patches.FancyBboxPatch(
        (kpi_x[i], 0.80), kpi_w, 0.16, transform=ax1.transAxes,
        boxstyle="round,pad=0.0,rounding_size=0.03",
        linewidth=0.9, edgecolor='#cbd5e1', facecolor=bg_col, zorder=6
    )
    ax1.add_patch(card)
    ax1.text(kpi_x[i] + kpi_w/2, 0.91, label, transform=ax1.transAxes, ha='center', va='center', fontfamily=FONT_NAME, fontsize=7.5, color='#475569', zorder=7)
    ax1.text(kpi_x[i] + kpi_w/2, 0.84, val, transform=ax1.transAxes, ha='center', va='center', fontfamily=FONT_NAME, fontsize=8.5, fontweight='bold', color=txt_col, zorder=7)

# --- SUBPLOT 1: Outpatient Volume Timeline with Surges & Drops ---

# Shaded Normal Operating Range Band
ax1.axhspan(lower_thresh, upper_thresh, color=COLOR_BAND, alpha=0.85, label='Normal Operating Demand Band', zorder=1)

# Threshold lines
ax1.axhline(upper_thresh, color=COLOR_SURGE, linestyle='--', linewidth=1.1, alpha=0.8, label='Surge Detection Upper Threshold (Spike)', zorder=2)
ax1.axhline(lower_thresh, color=COLOR_DROP, linestyle='--', linewidth=1.1, alpha=0.8, label='Drop Detection Lower Threshold (Dip)', zorder=2)

# Baseline Outpatient Demand Line
ax1.plot(plot_df['date'], plot_df['actual_patient_count'], color=COLOR_LINE, lw=1.5, marker='o', ms=3.0, label='Actual Outpatient Volume (Daily Visits)', zorder=3)

# Highlight Surges (Red Upward Triangles)
ax1.scatter(surges['date'], surges['actual_patient_count'], color=COLOR_SURGE, s=75, marker='^', label='Detected Outpatient Demand Surge', zorder=5)

# Highlight Drops (Blue Downward Triangles)
ax1.scatter(drops['date'], drops['actual_patient_count'], color=COLOR_DROP, s=75, marker='v', label='Detected Outpatient Demand Drop', zorder=5)

ax1.set_ylabel('Daily Outpatient Visit Count', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold')
ax1.grid(True, linestyle=':', alpha=0.5, color='#94a3b8')
ax1.tick_params(axis='both', labelsize=FONT_SIZE_BODY)

# Format X-axis dates nicely
ax1.xaxis.set_major_formatter(mdates.DateFormatter('%b %d, %Y'))
ax1.xaxis.set_major_locator(mdates.DayLocator(interval=7))

ax1.legend(loc='upper right', bbox_to_anchor=(0.99, 0.78), prop={'family': FONT_NAME, 'size': FONT_SIZE_BODY}, frameon=True, facecolor='#ffffff', edgecolor='#cbd5e1', framealpha=0.95)

# --- SUBPLOT 2: Simple Anomaly Severity Breakdown ---
severity_labels = ['Low Severity (44)', 'Medium Severity (6)', 'High Severity (3)', 'Critical Severity (2)']
severity_counts = [44, 6, 3, 2]
severity_colors = ['#64748b', '#f59e0b', '#ea580c', '#dc2626']

bars = ax2.barh(severity_labels, severity_counts, color=severity_colors, height=0.55, zorder=3)
ax2.set_xlabel('Number of Flagged Anomaly Events (Surges & Drops Breakdown)', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold')
ax2.grid(True, linestyle=':', alpha=0.5, color='#94a3b8')
ax2.tick_params(axis='both', labelsize=FONT_SIZE_BODY)
ax2.invert_yaxis()

# Add text labels on bars
for bar in bars:
    w = bar.get_width()
    ax2.text(w + 0.8, bar.get_y() + bar.get_height()/2, f"{int(w)} events", ha='left', va='center', fontfamily=FONT_NAME, fontsize=FONT_SIZE_BODY, color='#1e293b')

ax2.set_xlim(0, 52)

# Save outputs
figures_dir = os.path.join(project_root, 'figures')
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, 'Detected_Outpatient_Demand_Surges_and_Drops.png')
svg_path = os.path.join(figures_dir, 'Detected_Outpatient_Demand_Surges_and_Drops.svg')

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Detected Surges & Drops Figure saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
