import matplotlib.pyplot as plt
import matplotlib.patches as patches
import os

# Set font family to Times New Roman
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Create canvas
fig, ax = plt.subplots(figsize=(9.2, 11.5), dpi=300)
ax.set_xlim(0, 100)
ax.set_ylim(0, 105)
ax.axis('off')

# Styling constants strictly adhering to prompt:
FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 10
FONT_SIZE_TITLE = 8.5
FONT_SIZE_BODY = 8.0

COLOR_HEADER_BG = '#ffffff'
COLOR_BORDER = '#000000'
COLOR_ARROW = '#000000'

# Color palette per step matching reference image identity
COLOR_STEP1 = '#eff6ff' # Data Collection (Blue)
COLOR_STEP2 = '#f0fdf4' # Feature Preparation (Green)
COLOR_STEP3 = '#f3e8ff' # XGBoost Model (Purple)
COLOR_STEP4 = '#e0f2fe' # Future Demand Prediction (Light Blue)
COLOR_STEP5 = '#fff3cd' # SHAP Explainability (Warm Yellow/Orange)
COLOR_STEP6 = '#f8d7da' # Anomaly Detection (Soft Red)
COLOR_STEP7 = '#d3f0ed' # Resource Recommendation (Teal)
COLOR_STEP8 = '#dcd6f7' # Decision Support (Lavender)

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

def draw_step_box(ax, x, y, width, height, title, subtitle=None, bullets=None, bg_color='#ffffff'):
    box = patches.FancyBboxPatch(
        (x - width/2, y - height/2), width, height,
        boxstyle="round,pad=0,rounding_size=1.2",
        linewidth=1.1, edgecolor=COLOR_BORDER, facecolor=bg_color,
        zorder=3
    )
    ax.add_patch(box)
    
    if bullets:
        # Split layout: Title + Subtitle on left, Bullets on right
        x_left = x - width/2 + 2.5
        x_right = x + 1.5
        
        # Title Left
        ax.text(
            x_left, y + 1.8, title,
            ha='left', va='center', fontfamily=FONT_NAME,
            fontsize=FONT_SIZE_TITLE, fontweight='bold', color='black',
            zorder=4
        )
        # Subtitle Left
        if subtitle:
            ax.text(
                x_left, y - 1.8, subtitle,
                ha='left', va='center', fontfamily=FONT_NAME,
                fontsize=FONT_SIZE_BODY, color='black',
                linespacing=1.1, zorder=4
            )
            
        # Bullets Right
        bullet_str = "\n".join(bullets)
        ax.text(
            x_right, y, bullet_str,
            ha='left', va='center', fontfamily=FONT_NAME,
            fontsize=FONT_SIZE_BODY, color='black',
            linespacing=1.2, zorder=4
        )
    else:
        # Centered layout
        y_title = y + 1.8 if subtitle else y
        ax.text(
            x, y_title, title,
            ha='center', va='center', fontfamily=FONT_NAME,
            fontsize=FONT_SIZE_TITLE, fontweight='bold', color='black',
            zorder=4
        )
        if subtitle:
            ax.text(
                x, y - 1.8, subtitle,
                ha='center', va='center', fontfamily=FONT_NAME,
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
draw_header_box(ax, 50.0, 99.0, 86.0, 4.5, "End-to-End MediPredict Prediction and Decision-Support Workflow")

# --- STEP 1: Data Collection ---
draw_step_box(
    ax, 50.0, 87.0, 82.0, 11.0,
    "1. Data Collection",
    "Historical Hospital Data\n+ Future Input Data",
    ["• Patient counts", "• Resources", "• Weather & AQI", "• Calendar & Holidays"],
    COLOR_STEP1
)

# --- STEP 2: Feature Preparation ---
draw_step_box(
    ax, 50.0, 72.0, 82.0, 11.0,
    "2. Feature Preparation",
    "Create relevant features\nfrom raw data",
    ["• Time & Calendar Features", "• Weather & AQI Features", "• Operational Resource Features", "• Lag & Statistical Features"],
    COLOR_STEP2
)

# --- STEP 3: XGBoost Model ---
draw_step_box(
    ax, 50.0, 58.0, 82.0, 8.5,
    "3. XGBoost Model",
    "Train & Predict Outpatient Demand",
    None,
    COLOR_STEP3
)

# --- STEP 4, 5, 6: Parallel Branch Row ---
Y_BRANCH = 42.0
H_BRANCH = 13.0
W_BRANCH = 24.5 # Perfectly balanced width giving nice spacing gaps

# Step 4 (Left)
draw_step_box(
    ax, 21.5, Y_BRANCH, W_BRANCH, H_BRANCH,
    "4. Future Demand\nPrediction",
    "Predict outpatient\ncount for future date\n(by department)",
    None,
    COLOR_STEP4
)

# Step 5 (Middle)
draw_step_box(
    ax, 50.0, Y_BRANCH, W_BRANCH, H_BRANCH,
    "5. SHAP-Based\nExplainability",
    "Identify positive &\nnegative feature contributions\nfor the prediction",
    None,
    COLOR_STEP5
)

# Step 6 (Right)
draw_step_box(
    ax, 78.5, Y_BRANCH, W_BRANCH, H_BRANCH,
    "6. Anomaly\nDetection",
    "Detect abnormal\nspikes or drops\nin demand",
    None,
    COLOR_STEP6
)

# --- STEP 7: Resource Recommendation ---
draw_step_box(
    ax, 50.0, 25.0, 82.0, 9.0,
    "7. Resource Recommendation",
    "Compare predicted demand with available resources\nSuggest required doctors, nurses, beds, OPD rooms",
    None,
    COLOR_STEP7
)

# --- STEP 8: Decision Support for Hospital ---
# Outer box for Step 8
box8 = patches.FancyBboxPatch(
    (50.0 - 82.0/2, 10.0 - 12.0/2), 82.0, 12.0,
    boxstyle="round,pad=0,rounding_size=1.2",
    linewidth=1.1, edgecolor=COLOR_BORDER, facecolor=COLOR_STEP8,
    zorder=3
)
ax.add_patch(box8)

# Title for Step 8
ax.text(
    50.0, 13.8, "8. Decision Support for Hospital",
    ha='center', va='center', fontfamily=FONT_NAME,
    fontsize=FONT_SIZE_TITLE, fontweight='bold', color='black',
    zorder=4
)

# 4 Sub-items inside Step 8 Box
sub_items = ["Forecast\nDashboard", "Alerts &\nNotifications", "Resource\nPlanning", "Reports for\nManagement"]
sub_x = [22.0, 40.5, 59.5, 78.0]

for i in range(4):
    sub_box = patches.FancyBboxPatch(
        (sub_x[i] - 7.5, 7.2 - 2.5), 15.0, 5.0,
        boxstyle="round,pad=0,rounding_size=0.8",
        linewidth=0.8, edgecolor=COLOR_BORDER, facecolor='#ffffff',
        zorder=4
    )
    ax.add_patch(sub_box)
    ax.text(
        sub_x[i], 7.2, sub_items[i],
        ha='center', va='center', fontfamily=FONT_NAME,
        fontsize=FONT_SIZE_BODY, color='black',
        linespacing=1.1, zorder=5
    )


# --- ARROWS ---

# Step 1 -> Step 2
draw_arrow(ax, (50.0, 81.5), (50.0, 77.5))

# Step 2 -> Step 3
draw_arrow(ax, (50.0, 66.5), (50.0, 62.25))

# Step 3 -> Split Branches (4, 5, 6)
y_step3_bottom = 53.75
y_branch_top = Y_BRANCH + H_BRANCH/2

# Vertical down from Step 3 center to split Y coordinate
y_split = (y_step3_bottom + y_branch_top) / 2
ax.plot([50.0, 50.0], [y_step3_bottom, y_split], color=COLOR_ARROW, lw=1.1, zorder=2)
# Horizontal split bar across x=21.5 to x=78.5
ax.plot([21.5, 78.5], [y_split, y_split], color=COLOR_ARROW, lw=1.1, zorder=2)

# Downward arrows to 4, 5, 6
draw_arrow(ax, (21.5, y_split), (21.5, y_branch_top))
draw_arrow(ax, (50.0, y_split), (50.0, y_branch_top))
draw_arrow(ax, (78.5, y_split), (78.5, y_branch_top))

# Branches (4, 5, 6) -> Merge down to Step 7
y_branch_bottom = Y_BRANCH - H_BRANCH/2
y_step7_top = 29.5
y_merge = (y_branch_bottom + y_step7_top) / 2

# Lines down from 4, 5, 6 to merge line
ax.plot([21.5, 21.5], [y_branch_bottom, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)
ax.plot([50.0, 50.0], [y_branch_bottom, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)
ax.plot([78.5, 78.5], [y_branch_bottom, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)

# Horizontal merge bar
ax.plot([21.5, 78.5], [y_merge, y_merge], color=COLOR_ARROW, lw=1.1, zorder=2)

# Final arrow from merge bar down into Step 7
draw_arrow(ax, (50.0, y_merge), (50.0, y_step7_top))

# Step 7 -> Step 8
draw_arrow(ax, (50.0, 20.5), (50.0, 16.0))


# Save files
figures_dir = "d:/MediPredict/figures"
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, "End_to_End_MediPredict_Prediction_Decision_Support_Workflow.png")
svg_path = os.path.join(figures_dir, "End_to_End_MediPredict_Prediction_Decision_Support_Workflow.svg")

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Workflow Diagram saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
