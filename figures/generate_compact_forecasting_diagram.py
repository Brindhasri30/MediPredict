import matplotlib.pyplot as plt
import matplotlib.patches as patches
import os

# Set font family to Times New Roman
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Create figure with vertical layout for 7-step pipeline
fig, ax = plt.subplots(figsize=(7.5, 9.5), dpi=300)
ax.set_xlim(0, 100)
ax.set_ylim(0, 95)
ax.axis('off')

# Styling constants strictly adhering to prompt:
FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 10
FONT_SIZE_BODY = 8

COLOR_HEADER_BG = '#ffffff'
COLOR_BORDER = '#000000'
COLOR_ARROW = '#000000'

# Color palette per stage
COLOR_PURPLE = '#dcd6f7' # Historical Data
COLOR_BLUE   = '#d0e8ff' # Temporal & Env Factors
COLOR_TEAL   = '#cbe8f6' # Future Resource Inputs
COLOR_GREEN1 = '#d8f3dc' # Feature Prep
COLOR_GREEN2 = '#c8e6c9' # XGBoost Model
COLOR_YELLOW = '#fff3cd' # Demand Prediction
COLOR_PINK   = '#f8d7da' # SHAP & Recommendation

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

def draw_node_box(ax, x, y, width, height, line1, line2=None, bg_color='#ffffff'):
    box = patches.FancyBboxPatch(
        (x - width/2, y - height/2), width, height,
        boxstyle="round,pad=0,rounding_size=1.2",
        linewidth=1.1, edgecolor=COLOR_BORDER, facecolor=bg_color,
        zorder=3
    )
    ax.add_patch(box)
    
    if line2:
        text_str = f"{line1}\n{line2}"
    else:
        text_str = line1
        
    ax.text(
        x, y, text_str,
        ha='center', va='center', fontfamily=FONT_NAME,
        fontsize=FONT_SIZE_BODY, color='black',
        linespacing=1.25, zorder=4
    )

def draw_vertical_arrow(ax, x, y_start, y_end):
    ax.annotate(
        "",
        xy=(x, y_end), xycoords='data',
        xytext=(x, y_start), textcoords='data',
        arrowprops=dict(
            arrowstyle="-|>",
            color=COLOR_ARROW,
            lw=1.1,
            mutation_scale=10,
            shrinkA=0, shrinkB=0
        ),
        zorder=2
    )

# Coordinates
X_CENTER = 50.0
W_HEADER = 82.0
H_HEADER = 4.5

W_BOX = 72.0
H_BOX = 6.0

# Top Header
Y_HEADER = 90.0
draw_header_box(ax, X_CENTER, Y_HEADER, W_HEADER, H_HEADER, "Outpatient Demand Forecasting & Resource Allocation Workflow")

# 7 Steps Y positions
y_steps = [80.0, 68.0, 56.0, 44.0, 32.0, 20.0, 8.0]

# Nodes definition matching exact user text
steps_data = [
    ("Historical Patient Data", None, COLOR_PURPLE),
    ("Temporal & Environmental Factors", "• Day  • Month  • Weather  • AQI  • Holidays", COLOR_BLUE),
    ("Future Resource Inputs", "• Doctors  • Nurses  • Beds  • OPD Rooms", COLOR_TEAL),
    ("Feature Preparation", None, COLOR_GREEN1),
    ("XGBoost Forecasting Model", None, COLOR_GREEN2),
    ("Tomorrow / Future Patient Demand", None, COLOR_YELLOW),
    ("SHAP Explanation + Resource Recommendation", None, COLOR_PINK),
]

# Draw Nodes
for i, (title, subtitle, color) in enumerate(steps_data):
    draw_node_box(ax, X_CENTER, y_steps[i], W_BOX, H_BOX, title, subtitle, bg_color=color)

# Draw Arrows between consecutive nodes
for i in range(len(y_steps) - 1):
    y_start = y_steps[i] - H_BOX / 2
    y_end = y_steps[i+1] + H_BOX / 2
    draw_vertical_arrow(ax, X_CENTER, y_start, y_end)

# Save files
figures_dir = "d:/MediPredict/figures"
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, "Compact_Outpatient_Demand_Forecasting_Workflow.png")
svg_path = os.path.join(figures_dir, "Compact_Outpatient_Demand_Forecasting_Workflow.svg")

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Diagram saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
