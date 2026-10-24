import matplotlib.pyplot as plt
import os

# Set font family to Times New Roman strictly
plt.rcParams['font.family'] = 'serif'
plt.rcParams['font.serif'] = ['Times New Roman', 'Times', 'DejaVu Serif', 'serif']

FONT_NAME = 'Times New Roman'
FONT_SIZE_HEADER = 10.0
FONT_SIZE_LABEL = 8.5
FONT_SIZE_BODY = 8.0

categories = ['NORMAL', 'PATIENT_SURGE', 'PATIENT_DROP']
counts = [2135, 36, 19]
colors = ['#2b9348', '#d90429', '#f77f00']

# Function to render bar chart with given title
def make_chart(title_text, filename_prefix):
    fig, ax = plt.subplots(figsize=(8.0, 4.8), dpi=300)
    bars = ax.bar(categories, counts, color=colors, width=0.45, linewidth=0.8, edgecolor='#000000', zorder=3)
    
    # ax.set_title call removed per request
    ax.set_xlabel('Anomaly Type', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold', labelpad=8)
    ax.set_ylabel('Record Count', fontfamily=FONT_NAME, fontsize=FONT_SIZE_LABEL, fontweight='bold', labelpad=8)
    
    ax.grid(True, axis='y', linestyle=':', alpha=0.5, color='#94a3b8', zorder=1)
    ax.set_axisbelow(True)
    ax.tick_params(axis='both', labelsize=FONT_SIZE_BODY)
    ax.set_ylim(0, 2350)
    
    for bar in bars:
        height = bar.get_height()
        formatted_val = f"{height:,}"
        ax.text(
            bar.get_x() + bar.get_width() / 2.0, height + 45, formatted_val,
            ha='center', va='bottom', fontfamily=FONT_NAME, fontsize=8.5, fontweight='bold', color='#000000'
        )
        
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    figures_dir = os.path.join(project_root, 'figures')
    os.makedirs(figures_dir, exist_ok=True)

    png_path = os.path.join(figures_dir, f'{filename_prefix}.png')
    svg_path = os.path.join(figures_dir, f'{filename_prefix}.svg')

    plt.tight_layout()
    plt.savefig(png_path, dpi=300, bbox_inches='tight', facecolor='white')
    plt.savefig(svg_path, bbox_inches='tight', facecolor='white')
    plt.close()
    print(f"Chart '{title_text}' saved to:\nPNG: {png_path}\nSVG: {svg_path}")

make_chart('Detected Outpatient Demand Surges and Drops', 'Detected_Outpatient_Demand_Surges_and_Drops_Bar_Chart')
make_chart('Anomaly Type Distribution', 'Anomaly_Type_Distribution')
