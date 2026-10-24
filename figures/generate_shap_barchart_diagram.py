import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np
import os

# Set font family to Times New Roman strictly
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

FONT_NAME = 'Times New Roman'
FONT_SIZE_LABEL = 9.0
FONT_SIZE_BODY = 8.5

fig, ax = plt.subplots(figsize=(9.0, 6.2), dpi=300)

# Shortened, high-visibility feature names
features = [
    'Previous-day Demand',
    '7-day Demand Trend',
    'Air Quality Index (AQI)',
    'Weekday Pattern (Monday)',
    'Temperature (34.2°C)',
    'Doctor Availability',
    'Nurse Availability',
    'Rainfall (0 mm)',
    'Specialist Availability',
    'Holiday Schedule'
]

shap_values = [42.8, 28.4, 18.1, 14.6, 9.2, 5.3, 3.1, -4.2, -8.6, -14.7]

# Invert order for top feature at top of horizontal bar chart
features = features[::-1]
shap_values = shap_values[::-1]

colors = ['#dc2626' if v >= 0 else '#2563eb' for v in shap_values]

# Draw Bars with clean outlines
bars = ax.barh(features, shap_values, color=colors, height=0.55, edgecolor='#000000', linewidth=0.9, zorder=3)

# Axes, Lines & Dotted Gridlines
ax.axvline(0, color='#000000', linewidth=1.2, zorder=4)
ax.set_xlabel('SHAP Value (Impact on Outpatient Demand Prediction: + / - Patients)', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold', color='#000000', labelpad=8)
ax.grid(True, linestyle=':', alpha=0.6, color='#94a3b8', zorder=1)
ax.set_axisbelow(True)

# Make Y-axis feature label ticks BOLD and pitch dark
ax.tick_params(axis='both', labelsize=FONT_SIZE_BODY)
for label in ax.get_yticklabels():
    label.set_fontfamily(FONT_NAME)
    label.set_fontweight('bold')
    label.set_color('#000000')

for label in ax.get_xticklabels():
    label.set_fontfamily(FONT_NAME)
    label.set_fontweight('bold')
    label.set_color('#000000')

ax.set_xlim(-22, 52)

# Annotate exact SHAP values next to bars in BOLD HIGH-CONTRAST TEXT
for bar in bars:
    w = bar.get_width()
    y_pos = bar.get_y() + bar.get_height() / 2.0
    if w >= 0:
        text_val = f"+{w:.1f}"
        ax.text(w + 1.0, y_pos, text_val, ha='left', va='center', fontfamily=FONT_NAME, fontsize=8.5, fontweight='bold', color='#b91c1c')
    else:
        text_val = f"{w:.1f}"
        ax.text(w - 1.0, y_pos, text_val, ha='right', va='center', fontfamily=FONT_NAME, fontsize=8.5, fontweight='bold', color='#1d4ed8')

# High-contrast bold summary box on the lower right
kpi_box = patches.FancyBboxPatch(
    (15.5, 0.25), 34.5, 2.9,
    boxstyle="round,pad=0.2,rounding_size=0.03",
    linewidth=1.0, edgecolor='#000000', facecolor='#ffffff', alpha=0.98, zorder=6
)
ax.add_patch(kpi_box)

ax.text(17.0, 2.5, "Individual Prediction Summary", fontfamily=FONT_NAME, fontsize=8.5, fontweight='bold', color='#000000', zorder=7)
ax.text(17.0, 1.8, "• Base Expected Volume E[f(X)]: 1,120 patients", fontfamily=FONT_NAME, fontsize=8.0, fontweight='bold', color='#1e293b', zorder=7)
ax.text(17.0, 1.2, "• Net Feature Contribution ∑φᵢ: +94.0 patients", fontfamily=FONT_NAME, fontsize=8.0, fontweight='bold', color='#1e293b', zorder=7)
ax.text(17.0, 0.6, "• Final Model Prediction f(X): 1,214 patients", fontfamily=FONT_NAME, fontsize=8.5, fontweight='bold', color='#dc2626', zorder=7)

# Save outputs
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
figures_dir = os.path.join(project_root, 'figures')
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, 'SHAP_Individual_Prediction_Bar_Chart.png')
svg_path = os.path.join(figures_dir, 'SHAP_Individual_Prediction_Bar_Chart.svg')

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, dpi=300, bbox_inches='tight', facecolor='white')
print(f"Simple Bold SHAP Bar Chart saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
