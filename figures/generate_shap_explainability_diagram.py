import matplotlib.pyplot as plt
import matplotlib.patches as patches
import os

# Set font family to Times New Roman
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Create figure with vertical layout for SHAP Explainability pipeline with loop
fig, ax = plt.subplots(figsize=(8.0, 9.5), dpi=300)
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

# Color palette for 5 stages
COLOR_PURPLE = '#dcd6f7' # Input Features
COLOR_GREEN  = '#d8f3dc' # XGBoost Model
COLOR_BLUE   = '#d0e8ff' # SHAP Explainer
COLOR_YELLOW = '#fff3cd' # Drivers
COLOR_PINK   = '#f8d7da' # Human Readable Explanation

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
X_CENTER = 40.0 # Positioned left of center to allow ample room for loop on the right
W_HEADER = 84.0
H_HEADER = 4.5

W_BOX = 58.0
H_BOX = 6.5

# Top Header Removed Per User Request
# draw_header_box(ax, 50.0, Y_HEADER, W_HEADER, H_HEADER, "SHAP-Based Individual Prediction Explainability Workflow")

# 5 Steps Y positions
y_steps = [78.0, 62.0, 46.0, 30.0, 14.0]

# Nodes definition matching user prompt
steps_data = [
    ("Input Features", "Patient + Weather + Calendar + Resources", COLOR_PURPLE),
    ("XGBoost Model", "Predict Patient Count", COLOR_GREEN),
    ("SHAP Explainer", "Calculate Feature Contributions", COLOR_BLUE),
    ("Positive / Negative Drivers", "Feature Contributions", COLOR_YELLOW),
    ("Human-Readable Prediction Explanation", None, COLOR_PINK),
]

# Draw Nodes
for i, (title, subtitle, color) in enumerate(steps_data):
    draw_node_box(ax, X_CENTER, y_steps[i], W_BOX, H_BOX, title, subtitle, bg_color=color)

# Draw Sequential Downward Arrows
for i in range(len(y_steps) - 1):
    y_start = y_steps[i] - H_BOX / 2
    y_end = y_steps[i+1] + H_BOX / 2
    draw_vertical_arrow(ax, X_CENTER, y_start, y_end)

# --- CIRCULAR EXPLANATION LOOP (Right side curve from Node 5 back to Node 1) ---
x_box_right = X_CENTER + W_BOX / 2
x_loop_corner = 78.0

y_node5 = y_steps[4]
y_node1 = y_steps[0]

# Draw loop path: Right from Node 5 -> Up to Node 1 level -> Left into Node 1
# Segment 1: Right from Node 5
ax.plot([x_box_right, x_loop_corner], [y_node5, y_node5], color=COLOR_ARROW, lw=1.2, ls='--', zorder=2)
# Segment 2: Vertical Up line
ax.plot([x_loop_corner, x_loop_corner], [y_node5, y_node1], color=COLOR_ARROW, lw=1.2, ls='--', zorder=2)
# Segment 3: Left arrow into Node 1
ax.annotate(
    "",
    xy=(x_box_right, y_node1), xycoords='data',
    xytext=(x_loop_corner, y_node1), textcoords='data',
    arrowprops=dict(
        arrowstyle="-|>",
        color=COLOR_ARROW,
        lw=1.2,
        linestyle='--',
        mutation_scale=10,
        shrinkA=0, shrinkB=0
    ),
    zorder=2
)

# Text label for Circular Explanation Loop
ax.text(
    x_loop_corner + 3.0, (y_node1 + y_node5) / 2,
    "Circular Explanation Loop\n(Feedback & Model Recalibration)",
    ha='center', va='center', fontfamily=FONT_NAME,
    fontsize=FONT_SIZE_BODY, fontweight='bold', color='black',
    rotation=-90, bbox=dict(boxstyle="round,pad=0.4", fc="#ffffff", ec="#000000", lw=0.8),
    zorder=5
)

# Save files
figures_dir = "d:/MediPredict/figures"
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, "SHAP_Based_Individual_Prediction_Explainability.png")
svg_path = os.path.join(figures_dir, "SHAP_Based_Individual_Prediction_Explainability.svg")

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Diagram saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
