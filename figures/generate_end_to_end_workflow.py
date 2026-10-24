import matplotlib.pyplot as plt
import matplotlib.patches as patches
import os

# Set font family to Times New Roman
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Create canvas
fig, ax = plt.subplots(figsize=(9.2, 9.5), dpi=300)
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

# Color palette per layer matching reference aesthetic
COLOR_PURPLE = '#dcd6f7' # Presentation Layer
COLOR_GREEN  = '#d8f3dc' # Application / ML Service Layer
COLOR_PINK   = '#f8d7da' # Data Layer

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

# Coordinates
X_COL1 = 18.0
X_COL2 = 50.0
X_COL3 = 82.0

W_HEADER = 25.0
H_HEADER = 4.8

W_BOX1 = 23.0
W_BOX2 = 26.0
W_BOX3 = 23.0
H_BOX = 5.8

# Main Workflow Title Header Removed Per User Request
# draw_header_box(ax, 50.0, 99.0, 86.0, 4.5, "End-to-End MediPredict Prediction and Decision-Support Workflow")

# Layer Headers
Y_LAYER_HEADER = 90.0
draw_header_box(ax, X_COL1, Y_LAYER_HEADER, W_HEADER, H_HEADER, "Presentation & UI Layer")
draw_header_box(ax, X_COL2, Y_LAYER_HEADER, W_HEADER, H_HEADER, "Application & ML Service Layer")
draw_header_box(ax, X_COL3, Y_LAYER_HEADER, W_HEADER, H_HEADER, "Data & Storage Layer")

# Vertical positions for Column 1 (3 nodes)
y_col1 = [78.0, 56.0, 34.0]

# Vertical positions for Column 2 (5 nodes)
y_col2 = [78.0, 62.0, 46.0, 30.0, 14.0]

# Vertical positions for Column 3 (3 nodes)
y_col3 = [78.0, 54.0, 30.0]

# --- COLUMN 1 (Presentation & UI - Purple) ---
draw_node_box(ax, X_COL1, y_col1[0], W_BOX1, H_BOX, "Hospital Admin Dashboard", "(React 19 & TypeScript UI)", COLOR_PURPLE)
draw_node_box(ax, X_COL1, y_col1[1], W_BOX1, H_BOX, "Demand Forecast View", "(Interactive Outpatient Charts)", COLOR_PURPLE)
draw_node_box(ax, X_COL1, y_col1[2], W_BOX1, H_BOX, "Resource Optimization Portal", "(Staffing & Bed Decision UI)", COLOR_PURPLE)

# --- COLUMN 2 (Application & ML Service - Green) ---
draw_node_box(ax, X_COL2, y_col2[0], W_BOX2, H_BOX, "Spring Boot API Gateway", "(REST Endpoint & Request Auth)", COLOR_GREEN)
draw_node_box(ax, X_COL2, y_col2[1], W_BOX2, H_BOX, "Prediction Integration Service", "(Orchestration & Validation)", COLOR_GREEN)
draw_node_box(ax, X_COL2, y_col2[2], W_BOX2, H_BOX, "XGBoost Forecasting Engine", "(FastAPI Patient Demand Model)", COLOR_GREEN)
draw_node_box(ax, X_COL2, y_col2[3], W_BOX2, H_BOX, "SHAP Explainability Module", "(Feature Attribution & Impact)", COLOR_GREEN)
draw_node_box(ax, X_COL2, y_col2[4], W_BOX2, H_BOX, "Resource Optimization Engine", "(Staffing & Bed Allocation Solver)", COLOR_GREEN)

# --- COLUMN 3 (Data & Storage - Pink) ---
draw_node_box(ax, X_COL3, y_col3[0], W_BOX3, H_BOX, "PostgreSQL Database", "(EHR & Historical Patient Logs)", COLOR_PINK)
draw_node_box(ax, X_COL3, y_col3[1], W_BOX3, H_BOX, "Feature Store & Cache", "(Redis / In-Memory Store)", COLOR_PINK)
draw_node_box(ax, X_COL3, y_col3[2], W_BOX3, H_BOX, "ML Model Registry", "(Serialized XGBoost & SHAP Objects)", COLOR_PINK)

# --- ARROW CONNECTIONS ---

# Column 1 to Column 2 Box 1 (API Gateway)
x1_right = X_COL1 + W_BOX1 / 2
x2_left  = X_COL2 - W_BOX2 / 2

draw_arrow(ax, (x1_right, y_col1[0]), (x2_left, y_col2[0]))
draw_arrow(ax, (x1_right, y_col1[1]), (x2_left, y_col2[0]))
draw_arrow(ax, (x1_right, y_col1[2]), (x2_left, y_col2[0]))

# Vertical Pipeline in Column 2
draw_arrow(ax, (X_COL2, y_col2[0] - H_BOX/2), (X_COL2, y_col2[1] + H_BOX/2))
draw_arrow(ax, (X_COL2, y_col2[1] - H_BOX/2), (X_COL2, y_col2[2] + H_BOX/2))
draw_arrow(ax, (X_COL2, y_col2[2] - H_BOX/2), (X_COL2, y_col2[3] + H_BOX/2))
draw_arrow(ax, (X_COL2, y_col2[3] - H_BOX/2), (X_COL2, y_col2[4] + H_BOX/2))

# Column 2 to Column 3 Connections
x2_right = X_COL2 + W_BOX2 / 2
x3_left  = X_COL3 - W_BOX3 / 2

# Prediction Integration Service -> PostgreSQL
draw_arrow(ax, (x2_right, y_col2[1]), (x3_left, y_col3[0]))

# XGBoost Engine -> ML Model Registry
draw_arrow(ax, (x2_right, y_col2[2]), (x3_left, y_col3[2]))

# SHAP Module -> PostgreSQL
draw_arrow(ax, (x2_right, y_col2[3]), (x3_left, y_col3[0]))

# Resource Optimization Engine -> Feature Store & Cache
draw_arrow(ax, (x2_right, y_col2[4]), (x3_left, y_col3[1]))

# Decision-Support Feedback Loop: Resource Optimization Engine -> Presentation Layer
draw_arrow(ax, (X_COL2 - W_BOX2/2, y_col2[4]), (X_COL1 + W_BOX1/2, y_col1[2]))

# Save files
figures_dir = "d:/MediPredict/figures"
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, "End_to_End_MediPredict_Workflow.png")
svg_path = os.path.join(figures_dir, "End_to_End_MediPredict_Workflow.svg")

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"End-to-End Workflow Diagram saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
