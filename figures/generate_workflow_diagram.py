import matplotlib.pyplot as plt
import matplotlib.patches as patches
import os

# Set font family to Times New Roman
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

# Create figure with 4:3 aspect ratio matching standard publication figures
fig, ax = plt.subplots(figsize=(9.0, 8.5), dpi=300)
ax.set_xlim(0, 100)
ax.set_ylim(0, 100)
ax.axis('off')

# Styling constants strictly adhering to prompt:
# Font: Times New Roman, Size 8 for body text, 10 Bold for headers
FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 10
FONT_SIZE_BODY = 8

# Colors matching the reference image exactly
COLOR_PURPLE_BG = '#dcd6f7' # Presentation / Ingestion Layer (Pastel Purple)
COLOR_GREEN_BG = '#d8f3dc'  # Application / Preprocessing Layer (Pastel Green)
COLOR_PINK_BG = '#f8d7da'   # Data / Storage Layer (Pastel Red/Pink)
COLOR_HEADER_BG = '#ffffff'
COLOR_BORDER = '#000000'
COLOR_ARROW = '#000000'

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
        linespacing=1.2, zorder=4
    )

def draw_arrow(ax, x1, y1, x2, y2):
    # Calculate vector direction
    ax.annotate(
        "",
        xy=(x2, y2), xycoords='data',
        xytext=(x1, y1), textcoords='data',
        arrowprops=dict(
            arrowstyle="-|>",
            color=COLOR_ARROW,
            lw=1.0,
            mutation_scale=9,
            shrinkA=0, shrinkB=0
        ),
        zorder=2
    )

# Column centers
X_COL1 = 18.0
X_COL2 = 50.0
X_COL3 = 82.0

# Box dimensions
W_HEADER = 24.0
H_HEADER = 5.0

W_BOX1 = 22.0 # Col 1 width
W_BOX2 = 25.0 # Col 2 width
W_BOX3 = 22.0 # Col 3 width

H_BOX = 5.5   # Box height

# Top Headers Y
Y_HEADER = 94.0

draw_header_box(ax, X_COL1, Y_HEADER, W_HEADER, H_HEADER, "Data Ingestion Layer")
draw_header_box(ax, X_COL2, Y_HEADER, W_HEADER, H_HEADER, "Data Preprocessing Layer")
draw_header_box(ax, X_COL3, Y_HEADER, W_HEADER, H_HEADER, "Data & Feature Store Layer")

# Vertical positions for Column 1 (3 nodes)
y_col1 = [83.0, 62.0, 41.0]

# Vertical positions for Column 2 (5 nodes)
y_col2 = [83.0, 67.0, 51.0, 35.0, 19.0]

# Vertical positions for Column 3 (3 nodes)
y_col3 = [83.0, 67.0, 43.0]

# --- COLUMN 1 (Purple) ---
draw_node_box(ax, X_COL1, y_col1[0], W_BOX1, H_BOX, "EHR & Clinical Vitals Stream", "(Raw Patient Data)", COLOR_PURPLE_BG)
draw_node_box(ax, X_COL1, y_col1[1], W_BOX1, H_BOX, "Lab & Diagnostic Stream", "(Lab Results & ICU Logs)", COLOR_PURPLE_BG)
draw_node_box(ax, X_COL1, y_col1[2], W_BOX1, H_BOX, "Hospital Operational Logs", "(Admissions & Bed Status)", COLOR_PURPLE_BG)

# --- COLUMN 2 (Green) ---
draw_node_box(ax, X_COL2, y_col2[0], W_BOX2, H_BOX, "Data Ingestion & Cleaning Gateway", "(Validation & Deduplication)", COLOR_GREEN_BG)
draw_node_box(ax, X_COL2, y_col2[1], W_BOX2, H_BOX, "Missing Data & Outlier Handling", "(MICE Imputation & Z-Score Filter)", COLOR_GREEN_BG)
draw_node_box(ax, X_COL2, y_col2[2], W_BOX2, H_BOX, "Categorical & Acuity Encoding", "(One-Hot & Comorbidity Scoring)", COLOR_GREEN_BG)
draw_node_box(ax, X_COL2, y_col2[3], W_BOX2, H_BOX, "Temporal & Window Aggregations", "(24h / 48h Rolling Statistics)", COLOR_GREEN_BG)
draw_node_box(ax, X_COL2, y_col2[4], W_BOX2, H_BOX, "Feature Scaling & Normalization", "(StandardScaler & Robust Scaling)", COLOR_GREEN_BG)

# --- COLUMN 3 (Pink) ---
draw_node_box(ax, X_COL3, y_col3[0], W_BOX3, H_BOX, "Centralized Feature Database", "(PostgreSQL Database)", COLOR_PINK_BG)
draw_node_box(ax, X_COL3, y_col3[1], W_BOX3, H_BOX, "Feature Cache / Registry", "(Local Cache / Redis)", COLOR_PINK_BG)
draw_node_box(ax, X_COL3, y_col3[2], W_BOX3, H_BOX, "ML Pipeline Feature Matrix", "(XGBoost / LightGBM / LSTM)", COLOR_PINK_BG)


# --- ARROW CONNECTIONS ---

# Col 1 -> Col 2 Box 1 (Data Ingestion & Cleaning Gateway)
x1_col1_right = X_COL1 + W_BOX1 / 2
x1_col2_left  = X_COL2 - W_BOX2 / 2

draw_arrow(ax, x1_col1_right, y_col1[0], x1_col2_left, y_col2[0])
draw_arrow(ax, x1_col1_right, y_col1[1], x1_col2_left, y_col2[0])
draw_arrow(ax, x1_col1_right, y_col1[2], x1_col2_left, y_col2[0])

# Column 2 Sequential Pipeline (Top to Bottom)
draw_arrow(ax, X_COL2, y_col2[0] - H_BOX/2, X_COL2, y_col2[1] + H_BOX/2)
draw_arrow(ax, X_COL2, y_col2[1] - H_BOX/2, X_COL2, y_col2[2] + H_BOX/2)
draw_arrow(ax, X_COL2, y_col2[2] - H_BOX/2, X_COL2, y_col2[3] + H_BOX/2)
draw_arrow(ax, X_COL2, y_col2[3] - H_BOX/2, X_COL2, y_col2[4] + H_BOX/2)

# Column 2 -> Column 3 Connections
x2_col2_right = X_COL2 + W_BOX2 / 2
x2_col3_left  = X_COL3 - W_BOX3 / 2

# Col 2 Box 2 (Missing & Outliers) -> Col 3 Box 1 (Central Database)
draw_arrow(ax, x2_col2_right, y_col2[1], x2_col3_left, y_col3[0])

# Col 2 Box 3 (Categorical) -> Col 3 Box 1 (Central Database)
draw_arrow(ax, x2_col2_right, y_col2[2], x2_col3_left, y_col3[0])

# Col 2 Box 4 (Temporal) -> Col 3 Box 1 (Central Database)
draw_arrow(ax, x2_col2_right, y_col2[3], x2_col3_left, y_col3[0])

# Col 2 Box 5 (Scaling) -> Col 3 Box 3 (ML Pipeline Feature Matrix)
draw_arrow(ax, x2_col2_right, y_col2[4], x2_col3_left, y_col3[2])

# Save files
figures_dir = "d:/MediPredict/figures"
os.makedirs(figures_dir, exist_ok=True)

png_path = os.path.join(figures_dir, "Data_Preprocessing_Feature_Engineering_Workflow.png")
svg_path = os.path.join(figures_dir, "Data_Preprocessing_Feature_Engineering_Workflow.svg")

plt.tight_layout()
plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
print(f"Diagram saved successfully to:\nPNG: {png_path}\nSVG: {svg_path}")
