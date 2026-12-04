import sys
from pathlib import Path

import matplotlib
import matplotlib.pyplot as plt
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import figkit
import figure_demo

DEFAULT_FIGSIZE_IN = (6.4, 4.8)
THIN_LINE_PT = 0.3
SAMPLES = 50
DECAY_EPOCHS = 10.0
NOISE = 0.02
IMAGE_SIDE = 20
THROUGHPUT = [1.2e6, 1.5e6, 1.4e6, 0.9e6]
THROUGHPUT_ERROR = 1e5
METHODS = ["Baseline transformer", "Ours with retrieval", "Ours without retrieval", "Linear probe"]
DEMO_HEIGHT_MM = 72.0
EXPECTED_SLOP_RULES = {
    "size", "typeface", "font-embedding", "overlap", "title", "legend",
    "colormap", "axis-label", "unit", "offset", "line-weight", "style",
}


def default_styled_figure():
    matplotlib.rcdefaults()
    rng = np.random.default_rng(0)
    fig, (curve, image, bars) = plt.subplots(1, 3, figsize=DEFAULT_FIGSIZE_IN)
    epochs = np.arange(SAMPLES)
    curve.plot(epochs, np.exp(-epochs / DECAY_EPOCHS) + rng.normal(0, NOISE, SAMPLES), linewidth=THIN_LINE_PT, label="Loss")
    curve.set_title("Training loss over epochs")
    curve.set_ylabel("Loss")
    curve.legend()
    fig.colorbar(image.imshow(rng.random((IMAGE_SIDE, IMAGE_SIDE)), cmap="jet"), ax=image)
    image.set_xlabel("Position")
    bars.bar(METHODS, THROUGHPUT, yerr=THROUGHPUT_ERROR)
    bars.set_ylabel("Throughput")
    fig.suptitle("Results")
    return fig


def demo_issues(venue_name: str, span: str) -> list[figkit.Issue]:
    temperature, relaxation = figure_demo.load_measurements(figure_demo.DATA_PATH)
    coefficients, covariance = figure_demo.fit_arrhenius(temperature, relaxation)
    fig, (fit_ax, residual_ax) = figkit.new_figure(
        venue_name, span, DEMO_HEIGHT_MM, nrows=2, sharex=True,
        gridspec_kw={"height_ratios": figure_demo.PANEL_HEIGHT_RATIOS},
    )
    figure_demo.plot_fit(fit_ax, temperature, relaxation, coefficients, covariance)
    figure_demo.plot_residuals(residual_ax, temperature, relaxation, coefficients, covariance)
    figkit.label_panels(fig, [fit_ax, residual_ax], venue_name)
    issues = figkit.check(fig, venue_name, span)
    plt.close(fig)
    return issues


def main() -> None:
    slop = figkit.check(default_styled_figure(), "nature", "single")
    for issue in slop:
        print(issue)
    missed = EXPECTED_SLOP_RULES - {issue.rule for issue in slop}
    assert not missed, f"check missed {sorted(missed)} on the default-styled figure"
    for venue_name, venue in figkit.VENUES.items():
        for span in venue.spans_mm:
            issues = demo_issues(venue_name, span)
            assert not issues, f"reference figure fails {venue_name} {span}: {[str(issue) for issue in issues]}"
    print(f"check caught all {len(EXPECTED_SLOP_RULES)} slop rules and passed the reference figure in every venue span")


if __name__ == "__main__":
    main()
