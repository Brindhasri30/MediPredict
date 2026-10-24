import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np
import os

# Set font family to Times New Roman
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Create canvas
fig, ax = plt.subplots(figsize=(9.2, 12.0), dpi=300)
ax.set_xlim(0, 100)
ax.set_ylim(0, 105)
ax.axis('off')

# Styling constants strictly adhering to prompt:
FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 10
FONT_SIZE_TITLE = 9.0
FONT_SIZE_BODY = 8.0

COLOR_HEADER_BG = '#ffffff'
COLOR_BORDER = '#000000'
COLOR_ARROW = '#000000'

# Color palette per step matching reference image identity
COLOR_STEP1_BG = '#eff6ff'; COLOR_STEP1_TEXT = '#1d4ed8' # Data Collection (Blue)
COLOR_STEP2_BG = '#f0fdf4'; COLOR_STEP2_TEXT = '#15803d' # Feature Preparation (Green)
COLOR_STEP3_BG = '#fefce8'; COLOR_STEP3_TEXT = '#a16207' # XGBoost Model (Gold/Yellow)
COLOR_STEP4_BG = '#f3e8ff'; COLOR_STEP4_TEXT = '#7e22ce' # Demand Forecast (Purple)
COLOR_STEP5_BG = '#eff6ff'; COLOR_STEP5_TEXT = '#1d4ed8' # SHAP Explainability (Blue)
COLOR_STEP6_BG = '#f8d7da'; COLOR_STEP6_TEXT = '#b91c1c' # Anomaly Detection (Red)
COLOR_STEP7_BG = '#d3f0ed'; COLOR_STEP7_TEXT = '#0f766e' # Resource Optimization (Teal)
COLOR_STEP8_BG = '#e0e7ff'; COLOR_STEP8_TEXT = '#1d4ed8' # Decision Support (Indigo)

# --- VECTOR ICON DRAWING HELPERS ---

def draw_database_icon(ax, x, y, color):
    # 3 sleek database cylinder discs
    for dy in [1.4, 0.0, -1.4]:
        ellipse = patches.Ellipse((x, y + dy), 3.2, 1.2, edgecolor=color, facecolor=color, zorder=5)
        ax.add_patch(ellipse)

def draw_gear_icon(ax, x, y, color):
    # Sleek Gear cogwheel
    for angle in [0, 45, 90, 135]:
        rad = np.radians(angle)
        rect = patches.Rectangle((x - 0.4, y - 1.8), 0.8, 3.6, angle=angle, rotation_point='center', edgecolor=color, facecolor=color, zorder=5)
        ax.add_patch(rect)
    outer = patches.Circle((x, y), 1.5, edgecolor=color, facecolor=color, zorder=5)
    inner = patches.Circle((x, y), 0.7, edgecolor='#ffffff', facecolor='#ffffff', zorder=6)
    ax.add_patch(outer)
    ax.add_patch(inner)

def draw_brain_icon(ax, x, y, color):
    # Neural Network / Chip brain symbol
    rect = patches.FancyBboxPatch((x - 1.5, y - 1.5), 3.0, 3.0, boxstyle="round,pad=0,rounding_size=0.4", edgecolor=color, facecolor='none', lw=1.5, zorder=5)
    ax.add_patch(rect)
    # Pins
    for dp in [-0.8, 0.8]:
        ax.plot([x + dp, x + dp], [y + 1.5, y + 2.1], color=color, lw=1.2, zorder=5)
        ax.plot([x + dp, x + dp], [y - 1.5, y - 2.1], color=color, lw=1.2, zorder=5)
        ax.plot([x + 1.5, x + 2.1], [y + dp, y + dp], color=color, lw=1.2, zorder=5)
        ax.plot([x - 1.5, x - 2.1], [y + dp, y + dp], color=color, lw=1.2, zorder=5)
    # Core
    core = patches.Circle((x, y), 0.7, edgecolor=color, facecolor=color, zorder=6)
    ax.add_patch(core)

def draw_chart_icon(ax, x, y, color):
    # Upward trending graph arrow
    ax.plot([x-1.5, x-0.5, x+0.3, x+1.5], [y-1.0, y-0.2, y-0.6, y+1.2], color=color, lw=2.0, zorder=5)
    # Arrow head
    ax.plot([x+0.7, x+1.5, x+1.5], [y+1.2, y+1.2, y+0.4], color=color, lw=2.0, zorder=5)

def draw_shap_icon(ax, x, y, color):
    # Magnifying glass lens
    lens = patches.Circle((x - 0.4, y + 0.4), 1.3, edgecolor=color, facecolor='none', lw=1.8, zorder=5)
    ax.add_patch(lens)
    ax.plot([x + 0.5, x + 1.5], [y - 0.5, y - 1.5], color=color, lw=2.4, zorder=5)
    ax.text(x - 0.4, y + 0.4, "S", ha='center', va='center', fontfamily=FONT_NAME, fontsize=7, fontweight='bold', color=color, zorder=6)

def draw_alert_icon(ax, x, y, color):
    # Triangle alert sign
    triangle = patches.Polygon([[x, y + 1.8], [x - 1.8, y - 1.4], [x + 1.8, y - 1.4]], edgecolor=color, facecolor='none', lw=1.8, zorder=5)
    ax.add_patch(triangle)
    ax.text(x, y - 0.2, "!", ha='center', va='center', fontfamily=FONT_NAME, fontsize=11, fontweight='bold', color=color, zorder=6)

def draw_clipboard_icon(ax, x, y, color):
    # Clipboard checklist
    rect = patches.Rectangle((x - 1.4, y - 1.8), 2.8, 3.4, edgecolor=color, facecolor='none', lw=1.5, zorder=5)
    clip = patches.Rectangle((x - 0.7, y + 1.2), 1.4, 0.8, edgecolor=color, facecolor=color, zorder=6)
    ax.add_patch(rect)
    ax.add_patch(clip)
    for dy in [0.4, -0.3, -1.0]:
        ax.plot([x - 0.8, x + 0.8], [y + dy, y + dy], color=color, lw=1.2, zorder=6)

def draw_hospital_icon(ax, x, y, color):
    # Hospital building icon
    bldg = patches.Rectangle((x - 1.6, y - 1.6), 3.2, 3.2, edgecolor=color, facecolor=color, zorder=5)
    ax.add_patch(bldg)
    ax.plot([x - 0.9, x + 0.9], [y, y], color='#ffffff', lw=2.2, zorder=6)
    ax.plot([x, x], [y - 0.9, y + 0.9], color='#ffffff', lw=2.2, zorder=6)


# --- GENERAL BOX DRAWING FUNCTION ---
def draw_neat_box(ax, x, y, width, height, title, subtitle, title_color, bg_color, icon_fn=None, left_margin=8.0):
    box = patches.FancyBboxPatch(
        (x - width/2, y - height/2), width, height,
        boxstyle="round,pad=0,rounding_size=1.2",
        linewidth=1.1, edgecolor=COLOR_BORDER, facecolor=bg_color,
        zorder=3
    )
    ax.add_patch(box)
    
    if icon_fn:
        # Icon positioned on the left edge inside the box
        x_icon = x - width/2 + 3.8
        icon_fn(ax, x_icon, y, title_color)
        x_text = x - width/2 + left_margin
    else:
        x_text = x
        
    # Title Text
    y_title = y + 1.8 if subtitle else y
    ax.text(
        x_text, y_title, title,
        ha='left', va='center', fontfamily=FONT_NAME,
        fontsize=FONT_SIZE_TITLE, fontweight='bold', color=title_color,
        zorder=4
    )
    
    # Subtitle Text (Tightly proportioned under title)
    if subtitle:
        y_subtitle = y - 1.6
        ax.text(
            x_text, y_subtitle, subtitle,
            ha='left', va='center', fontfamily=FONT_NAME,
            fontsize=FONT_SIZE_BODY, color='black',
            linespacing=1.15, zorder=4
        )

def draw_arrow(ax, start, end):
    ax.annotate(
        "",
        xy=end, xycoords='data',
        xytext=start, textcoords='data',
        arrowprops=dict(
            arrowstyle="-|>",
            color=COLOR_ARROW,
            lw=1.1,
            mutation_scale=10,
            shrinkA=0, shrinkB=0
        ),
        zorder=2
    )

# --- TOP MAIN HEADER ---
def draw_header_box(ax, x, y, width, height, title):
    box = patches.Rectangle(
        (x - width/2, y - height/2), width, height,
        linewidth=1.2, edgecolor=COLOR_BORDER, facecolor=COLOR_HEADER_BG,
        zorder=3
    )
    ax.add_patch(box)
    ax.text(
        x, y, title,
        ha='center', va='center', fontfamily=FONT_NAME,
        fontsize=FONT_SIZE_HEADER, fontweight='bold', color='black',
        zorder=4
    )

# --- TOP MAIN HEADER REMOVED PER USER REQUEST ---
# draw_header_box(ax, 50.0, 100.0, 86.0, 4.5, "End-to-End MediPredict Prediction and Decision-Support Workflow")

# --- UNIFORM CENTRAL COLUMN BOXES ---
W_MAIN = 58.0

# Step 1: Data Collection
draw_neat_box(
    ax, 50.0, 88.0, W_MAIN, 9.5,
    "1. Data Collection",
    "Historical hospital data\n+ Future operational inputs",
    COLOR_STEP1_TEXT, COLOR_STEP1_BG, draw_database_icon, left_margin=8.5
)

# Step 2: Feature Preparation
draw_neat_box(
    ax, 50.0, 74.5, W_MAIN, 11.0,
    "2. Feature Preparation",
    "Time & calendar features\nWeather & air quality\nResource availability",
    COLOR_STEP2_TEXT, COLOR_STEP2_BG, draw_gear_icon, left_margin=8.5
)

# Step 3: XGBoost Model
draw_neat_box(
    ax, 50.0, 61.0, W_MAIN, 9.5,
    "3. XGBoost Model",
    "Predict future\noutpatient demand",
    COLOR_STEP3_TEXT, COLOR_STEP3_BG, draw_brain_icon, left_margin=8.5
)

# --- PARALLEL BRANCH ROW (Steps 4, 5, 6) ---
Y_BRANCH = 44.0
H_BRANCH = 12.5
W_BRANCH = 27.0

# Step 4 (Left)
draw_neat_box(
    ax, 20.0, Y_BRANCH, W_BRANCH, H_BRANCH,
    "4. Demand\nForecast",
    "Predicted outpatient\ndemand for future date",
    COLOR_STEP4_TEXT, COLOR_STEP4_BG, draw_chart_icon, left_margin=7.5
)

# Step 5 (Middle)
draw_neat_box(
    ax, 50.0, Y_BRANCH, W_BRANCH, H_BRANCH,
    "5. SHAP\nExplainability",
    "Feature contributions\n(positive / negative\nimpact)",
    COLOR_STEP5_TEXT, COLOR_STEP5_BG, draw_shap_icon, left_margin=7.5
)

# Step 6 (Right)
draw_neat_box(
    ax, 80.0, Y_BRANCH, W_BRANCH, H_BRANCH,
    "6. Anomaly\nDetection",
    "Detect unusual\nspikes or drops",
    COLOR_STEP6_TEXT, COLOR_STEP6_BG, draw_alert_icon, left_margin=7.5
)

# Step 7: Resource Optimization
draw_neat_box(
    ax, 50.0, 27.0, W_MAIN, 11.5,
    "7. Resource Optimization",
    "Compare required vs available\nresources (doctors, nurses,\nbeds, OPD rooms, etc.)",
    COLOR_STEP7_TEXT, COLOR_STEP7_BG, draw_clipboard_icon, left_margin=8.5
)

# Step 8: Decision Support
draw_neat_box(
    ax, 50.0, 13.0, W_MAIN, 9.5,
    "8. Decision Support",
    "Actionable insights & alerts\nfor hospital administrators",
    COLOR_STEP8_TEXT, COLOR_STEP8_BG, draw_hospital_icon, left_margin=8.5
)


# --- ARROWS ---

# Step 1 -> Step 2
draw_arrow(ax, (50.0, 83.25), (50.0, 80.0))

# Step 2 -> Step 3
draw_arrow(ax, (50.0, 69.0), (50.0, 65.75))

# Step 3 -> Split Branches (4, 5, 6)
y_step3_bottom = 56.25
y_branch_top = Y_BRANCH + H_BRANCH/2

y_split = (y_step3_bottom + y_branch_top) / 2
ax.plot([50.0, 50.0], [y_step3_bottom, y_split], color=COLOR_ARROW, lw=1.1, zorder=2)
ax.plot([20.0, 80.0], [y_split, y_split], color=COLOR_ARROW, lw=1.1, zorder=2)

draw_arrow(ax, (20.0, y_split), (20.0, y_branch_top))
draw_arrow(ax, (50.0, y_split), (50.0, y_branch_top))
draw_arrow(ax, (80.0, y_split), (80.0, y_branch_top))

# Branches (4, 5, 6) -> Merge down to Step 7
y_branch_bottom = Y_BRANCH - H_BRANCH/2
y_step7_top = 32.75
y_merge = (y_branch_bottom + y_step7_top) / 2

ax.plot([20.0, 20.0], [y_branch_bottom, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)
ax.plot([50.0, 50.0], [y_branch_bottom, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)
ax.plot([80.0, 80.0], [y_branch_bottom, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)

ax.plot([20.0, 80.0], [y_merge, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)
draw_arrow(ax, (50.0, y_merge), (50.0, y_step7_top))

# Step 7 -> Step 8
draw_arrow(ax, (50.0, 21.25), (50.0, 17.75))


# Save files
figures_dir = "d:/MediPredict/figures"
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, "End_to_End_MediPredict_Prediction_Decision_Support_Workflow.png")
svg_path = os.path.join(figures_dir, "End_to_End_MediPredict_Prediction_Decision_Support_Workflow.svg")

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Refined Neat Workflow Diagram saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
