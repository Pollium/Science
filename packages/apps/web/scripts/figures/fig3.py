import sys
from pathlib import Path

import numpy as np
from matplotlib.ticker import MultipleLocator

ROOT = Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "craft"))
import figkit

VENUE = "aps"
SPAN = "single"
HEIGHT_MM = 72.0
DATA_PATH = Path(__file__).with_name("fig3_data.csv")
OUTPUT_PATH = ROOT / "packages/apps/web/public/figures/fig3.svg"
WORKSPACE_PATH = ROOT / "deploy/workspace/revision/figures/fig3.pdf"

SEED = 20261204
GRID_POINTS = 64
HALF_WIDTH_NM = 6.0
NOMINAL_PERCENT = 5.0
CORE_DEPLETION_PERCENT = 3.1
CORE_RADIUS_NM = 1.6
SHELL_ENRICHMENT_PERCENT = 4.2
SHELL_OFFSET_NM = (2.4, 1.1)
SHELL_RADIUS_NM = (1.9, 1.3)
NOISE_PERCENT = 0.35
COLOUR_LIMITS = (0.0, 10.0)
COLOURMAP = "cividis"
POSITION_TICK_NM = 4.0


def simulate(path: Path) -> None:
    rng = np.random.default_rng(SEED)
    axis = np.linspace(-HALF_WIDTH_NM, HALF_WIDTH_NM, GRID_POINTS)
    x, y = np.meshgrid(axis, axis)
    core = CORE_DEPLETION_PERCENT * np.exp(-(x ** 2 + y ** 2) / (2 * CORE_RADIUS_NM ** 2))
    shell = SHELL_ENRICHMENT_PERCENT * np.exp(-((x - SHELL_OFFSET_NM[0]) ** 2 / (2 * SHELL_RADIUS_NM[0] ** 2) + (y - SHELL_OFFSET_NM[1]) ** 2 / (2 * SHELL_RADIUS_NM[1] ** 2)))
    field = NOMINAL_PERCENT - core + shell + rng.normal(0.0, NOISE_PERCENT, x.shape)
    np.savetxt(path, field, delimiter=",", fmt="%.3f")


def main() -> None:
    if not DATA_PATH.exists():
        simulate(DATA_PATH)
    field = np.loadtxt(DATA_PATH, delimiter=",")
    fig, ax = figkit.new_figure(VENUE, SPAN, HEIGHT_MM)
    extent = (-HALF_WIDTH_NM, HALF_WIDTH_NM, -HALF_WIDTH_NM, HALF_WIDTH_NM)
    image = ax.imshow(field, origin="lower", extent=extent, cmap=COLOURMAP, vmin=COLOUR_LIMITS[0], vmax=COLOUR_LIMITS[1], interpolation="nearest")
    ax.set_aspect("equal")
    ax.xaxis.set_major_locator(MultipleLocator(POSITION_TICK_NM))
    ax.yaxis.set_major_locator(MultipleLocator(POSITION_TICK_NM))
    ax.set_xlabel("[100] position (nm)")
    ax.set_ylabel("[010] position (nm)")
    bar = fig.colorbar(image, ax=ax)
    bar.set_label("Re concentration (at.%)")
    issues = figkit.check(fig, VENUE, SPAN)
    if issues:
        raise figkit.FigureCheckError(issues)
    fig.savefig(OUTPUT_PATH, transparent=True, metadata={"Date": None})
    fig.savefig(WORKSPACE_PATH, metadata=figkit.PDF_METADATA)


if __name__ == "__main__":
    main()
