import csv
import sys
from pathlib import Path

from matplotlib.ticker import MultipleLocator

ROOT = Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "craft"))
import figkit

VENUE = "arxiv"
SPAN = "full"
HEIGHT_MM = 62.0
DATA_PATH = Path(__file__).with_name("fig1_data.csv")
WEB_PATH = ROOT / "packages/apps/web/public/figures/fig1.svg"
TEMPLATE_PATH = ROOT / "templates/sample/figures/fig1.pdf"
WORKSPACE_PATH = ROOT / "deploy/workspace/demo/figures/fig1.pdf"

CLASSIFIERS = ["PTM", "a-CNA", "CNA", "Joint"]
COLOURS = {"PTM": "#0072B2", "a-CNA": "#009E73", "CNA": "#CC79A7", "Joint": "#000000"}
LABELS = {"PTM": "PTM", "a-CNA": "Adaptive CNA", "CNA": "CNA", "Joint": "Joint template (this work)"}
THRESHOLD = 0.7
BAND_ALPHA = 0.18
LINE_WIDTH = 1.0
MARKER_SIZE = 3.0
REFERENCE_DASH = (0, (3.0, 2.0))
REFERENCE_WIDTH = 0.6
REFERENCE_COLOUR = "#666666"
ACCURACY_LIMITS = (0.0, 1.03)
TEMPERATURE_LIMITS = (0.15, 1.0)
TEMPERATURE_TICK = 0.2


def load(path: Path) -> dict[str, dict[str, list[float]]]:
    series: dict[str, dict[str, list[float]]] = {}
    with path.open() as handle:
        for row in csv.DictReader(handle):
            columns = series.setdefault(row["classifier"], {})
            for key, value in row.items():
                if key != "classifier":
                    columns.setdefault(key, []).append(float(value))
    return series


def draw(ax, series, measure: str) -> None:
    for name in CLASSIFIERS:
        columns = series[name]
        ax.fill_between(columns["t_over_tm"], columns[f"{measure}_low"], columns[f"{measure}_high"], color=COLOURS[name], alpha=BAND_ALPHA, linewidth=0)
        ax.plot(columns["t_over_tm"], columns[measure], color=COLOURS[name], linewidth=LINE_WIDTH, marker="o", markersize=MARKER_SIZE, label=LABELS[name])
    ax.axvline(THRESHOLD, color=REFERENCE_COLOUR, linewidth=REFERENCE_WIDTH, linestyle=REFERENCE_DASH)
    ax.set_xlim(*TEMPERATURE_LIMITS)
    ax.xaxis.set_major_locator(MultipleLocator(TEMPERATURE_TICK))
    ax.set_xlabel(r"Temperature relative to melting, $T/T_\mathrm{m}$")


def main() -> None:
    series = load(DATA_PATH)
    fig, (bulk_ax, fault_ax) = figkit.new_figure(VENUE, SPAN, HEIGHT_MM, ncols=2, sharey=True)
    draw(bulk_ax, series, "bulk")
    bulk_ax.set_ylim(*ACCURACY_LIMITS)
    bulk_ax.set_ylabel("Bulk atoms labelled fcc (fraction)")
    draw(fault_ax, series, "fault")
    fault_ax.set_ylabel("Fault atoms labelled hcp (fraction)")
    fault_ax.legend(loc="lower left")
    figkit.label_panels(fig, [bulk_ax, fault_ax], VENUE)
    issues = figkit.check(fig, VENUE, SPAN)
    if issues:
        raise figkit.FigureCheckError(issues)
    fig.savefig(WEB_PATH, transparent=True, metadata={"Date": None})
    fig.savefig(TEMPLATE_PATH, metadata=figkit.PDF_METADATA)
    fig.savefig(WORKSPACE_PATH, metadata=figkit.PDF_METADATA)


if __name__ == "__main__":
    main()
