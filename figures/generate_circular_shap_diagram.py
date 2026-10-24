import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np
import os

# Set font family to Times New Roman
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Create canvas for circular layout
fig, ax = plt.subplots(figsize=(9.0, 9.5), dpi=300)
ax.set_xlim(0, 100)
ax.set_ylim(0, 105)
ax.axis('off')

# Styling constants strictly adhering to prompt:
FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 10
FONT_SIZE_TITLE = 8.5
FONT_SIZE_BODY = 8.0
FONT_SIZE_BADGE = 8.0

COLOR_HEADER_BG = '#ffffff'
COLOR_BORDER = '#000000'
COLOR_ARROW = '#1a1a1a'

# Pastel fills matching the reference image's color identity per step
COLOR_BG1 = '#eff6ff' # Step 1: Pastel Blue
COLOR_BG2 = '#f0fdf4' # Step 2: Pastel Green
COLOR_BG3 = '#f3e8ff' # Step 3: Pastel Purple
COLOR_BG4 = '#fff3cd' # Step 4: Pastel Orange/Yellow
COLOR_BG5 = '#f8d7da' # Step 5: Pastel Red/Pink

# Darker accent colors for Step Badges
COLOR_BADGE1 = '#1d4ed8'
COLOR_BADGE2 = '#15803d'
COLOR_BADGE3 = '#7e22ce'
COLOR_BADGE4 = '#b45309'
COLOR_BADGE5 = '#b91c1c'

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

def draw_perfect_compact_box(ax, x, y, width, height, step_num, title, body_text, bg_color, badge_color):
    # Compact rounded box
    box = patches.FancyBboxPatch(
        (x - width/2, y - height/2), width, height,
        boxstyle="round,pad=0,rounding_size=1.2",
        linewidth=1.1, edgecolor=COLOR_BORDER, facecolor=bg_color,
        zorder=3
    )
    ax.add_patch(box)
    
    # Circular Step Badge placed on top edge
    badge_radius = 2.0
    badge_y = y + height/2
    badge = patches.Circle(
        (x, badge_y), badge_radius,
        linewidth=1.0, edgecolor=COLOR_BORDER, facecolor=badge_color,
        zorder=5
    )
    ax.add_patch(badge)
    ax.text(
        x, badge_y, str(step_num),
        ha='center', va='center', fontfamily=FONT_NAME,
        fontsize=FONT_SIZE_BADGE, fontweight='bold', color='white',
        zorder=6
    )
    
    # Title Text positioned cleanly below badge
    y_title = y + height/2 - 3.8
    ax.text(
        x, y_title, title,
        ha='center', va='center', fontfamily=FONT_NAME,
        fontsize=FONT_SIZE_TITLE, fontweight='bold', color='black',
        linespacing=1.1, zorder=4
    )
    
    # Body Text centered under title without blank vertical gap
    y_body = y - 2.5
    ax.text(
        x, y_body, body_text,
        ha='center', va='center', fontfamily=FONT_NAME,
        fontsize=FONT_SIZE_BODY, color='black',
        linespacing=1.15, zorder=4
    )

# --- TOP HEADER REMOVED PER USER REQUEST ---
# draw_header_box(ax, 50.0, 99.0, 84.0, 4.5, "SHAP-Based Individual Prediction Explainability Workflow")

# --- 5 PERFECT COMPACT NODES CIRCULAR POSITIONS ---
W_BOX = 27.5
H_BOX = 14.5  # Perfectly balanced height eliminating blank gaps

# Precise X, Y centers for balanced pentagon arrangement
coords = [
    (50.0, 78.0), # Node 1 (Top)
    (78.5, 56.0), # Node 2 (Top-Right)
    (67.5, 20.0), # Node 3 (Bottom-Right)
    (32.5, 20.0), # Node 4 (Bottom-Left)
    (21.5, 56.0), # Node 5 (Top-Left)
]

# Content definitions adhering to user prompt structure & Times New Roman 8pt text
node_data = [
    (1, "Input Features", "Patient + Weather +\nCalendar + Resources", COLOR_BG1, COLOR_BADGE1),
    (2, "XGBoost Model", "Predict Patient Count\n(Gradient Boosted Trees)", COLOR_BG2, COLOR_BADGE2),
    (3, "SHAP Explainer", "Calculate Feature\nContributions", COLOR_BG3, COLOR_BADGE3),
    (4, "Positive / Negative\nFeature Contributions", "Positive (Increase Demand)\nNegative (Decrease Demand)", COLOR_BG4, COLOR_BADGE4),
    (5, "Human-Readable\nPrediction Explanation", "Clear explanation of why\nthe prediction was made", COLOR_BG5, COLOR_BADGE5),
]

# Draw Boxes
for i, (x, y) in enumerate(coords):
    step_num, title, body, bg_col, badge_col = node_data[i]
    draw_perfect_compact_box(ax, x, y, W_BOX, H_BOX, step_num, title, body, bg_col, badge_col)

# --- CURVED ARROW CONNECTIONS (Clockwise Flow) ---
def draw_curved_arrow(ax, p_start, p_end, rad=0.25):
    ax.annotate(
        "",
        xy=p_end, xycoords='data',
        xytext=p_start, textcoords='data',
        arrowprops=dict(
            arrowstyle="-|>",
            color=COLOR_ARROW,
            lw=1.2,
            mutation_scale=12,
            shrinkA=3, shrinkB=3,
            connectionstyle=f"arc3,rad={rad}"
        ),
        zorder=2
    )

# Arrow 1 -> 2 (Top to Top-Right)
draw_curved_arrow(ax, (63.8, 78.0), (78.5, 64.5), rad=-0.25)

# Arrow 2 -> 3 (Top-Right to Bottom-Right)
draw_curved_arrow(ax, (78.5, 47.5), (67.5, 28.5), rad=-0.25)

# Arrow 3 -> 4 (Bottom-Right to Bottom-Left)
draw_curved_arrow(ax, (53.0, 20.0), (47.0, 20.0), rad=-0.18)

# Arrow 4 -> 5 (Bottom-Left to Top-Left)
draw_curved_arrow(ax, (32.5, 28.5), (21.5, 47.5), rad=-0.25)

# Arrow 5 -> 1 (Top-Left to Top)
draw_curved_arrow(ax, (21.5, 64.5), (36.2, 78.0), rad=-0.25)

# Save outputs
figures_dir = "d:/MediPredict/figures"
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, "Circular_SHAP_Prediction_Explainability.png")
svg_path = os.path.join(figures_dir, "Circular_SHAP_Prediction_Explainability.svg")

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Compact Circular Diagram saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
