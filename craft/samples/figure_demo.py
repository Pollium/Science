import sys
from pathlib import Path

import matplotlib as mpl
import numpy as np
from matplotlib.ticker import FuncFormatter, MultipleLocator

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import figkit

VENUE = "arxiv"
SPAN = "half"
HEIGHT_MM = 74.0
DATA_PATH = Path(__file__).with_name("figure_demo_data.csv")
OUTPUT_STEM = Path(__file__).with_name("figure_demo")

SEED = 20261204
BOLTZMANN_EV_PER_K = 8.617333262e-5
LOWEST_TEMPERATURE_K = 200.0
HIGHEST_TEMPERATURE_K = 320.0
TEMPERATURE_STEP_K = 10.0
TEMPERATURES_K = np.arange(LOWEST_TEMPERATURE_K, HIGHEST_TEMPERATURE_K + TEMPERATURE_STEP_K, TEMPERATURE_STEP_K)
REPEATS_PER_TEMPERATURE = 5
ACTIVATION_ENERGY_EV = 0.30
ATTEMPT_TIME_MS = 1.0e-6
LOG_NOISE_SD = 0.12
T_CRITICAL_95_DF4 = 2.776
T_CRITICAL_95_DF63 = 1.998
INVERSE_TEMPERATURE_SCALE = 1000.0
MODEL_SAMPLES = 200
PERCENT = 100.0
RESIDUAL_LIMIT_PERCENT = 40.0
RESIDUAL_TICK_PERCENT = 20.0
INVERSE_TEMPERATURE_TICK = 0.5

MEASUREMENT_COLOUR = "#0072B2"
MODEL_COLOUR = "#000000"
BAND_COLOUR = "#BBBBBB"
RESIDUAL_ALPHA = 0.65
RESIDUAL_MARKER_SIZE = 2.6
REFERENCE_DASH = (0, (3.0, 2.0))
REFERENCE_WIDTH = 0.6
MODEL_WIDTH = 0.9
ERRORBAR_WIDTH = 0.75
PANEL_HEIGHT_RATIOS = (2.3, 1.0)
ANNOTATION_ANCHOR = (0.96, 0.06)
MEASUREMENT_ZORDER = 3
CSV_HEADER = "temperature_k,repeat,relaxation_ms"
CSV_FORMATS = ["%.1f", "%d", "%.6g"]
RELAXATION_COLUMN = 2


def simulate_measurements(path: Path) -> None:
    rng = np.random.default_rng(SEED)
    temperature = np.repeat(TEMPERATURES_K, REPEATS_PER_TEMPERATURE)
    repeat = np.tile(np.arange(1, REPEATS_PER_TEMPERATURE + 1), TEMPERATURES_K.size)
    expected = ATTEMPT_TIME_MS * np.exp(ACTIVATION_ENERGY_EV / (BOLTZMANN_EV_PER_K * temperature))
    relaxation = expected * np.exp(rng.normal(0.0, LOG_NOISE_SD, temperature.size))
    rows = np.column_stack([temperature, repeat, relaxation])
    np.savetxt(path, rows, delimiter=",", header=CSV_HEADER, comments="", fmt=CSV_FORMATS)


def load_measurements(path: Path) -> tuple[np.ndarray, np.ndarray]:
    table = np.loadtxt(path, delimiter=",", skiprows=1)
    return table[:, 0], table[:, RELAXATION_COLUMN]


def fit_arrhenius(temperature: np.ndarray, relaxation: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    return np.polyfit(1.0 / temperature, np.log(relaxation), 1, cov=True)


def model_band(coefficients: np.ndarray, covariance: np.ndarray, temperature: np.ndarray):
    design = np.column_stack([1.0 / temperature, np.ones_like(temperature)])
    log_mean = design @ coefficients
    log_se = np.sqrt(np.einsum("ij,jk,ik->i", design, covariance, design))
    half_width = T_CRITICAL_95_DF63 * log_se
    return np.exp(log_mean), np.exp(log_mean - half_width), np.exp(log_mean + half_width)


def geometric_summary(temperature: np.ndarray, relaxation: np.ndarray):
    levels = np.unique(temperature)
    logs = [np.log(relaxation[temperature == level]) for level in levels]
    centre = np.array([values.mean() for values in logs])
    half_width = np.array([T_CRITICAL_95_DF4 * values.std(ddof=1) / np.sqrt(values.size) for values in logs])
    return levels, np.exp(centre), np.exp(centre - half_width), np.exp(centre + half_width)


def inverse_temperature(temperature: np.ndarray) -> np.ndarray:
    return INVERSE_TEMPERATURE_SCALE / temperature


def plot_fit(ax, temperature, relaxation, coefficients, covariance) -> None:
    dense = np.linspace(temperature.min(), temperature.max(), MODEL_SAMPLES)
    model, lower, upper = model_band(coefficients, covariance, dense)
    ax.fill_between(inverse_temperature(dense), lower, upper, color=BAND_COLOUR, linewidth=0)
    ax.plot(inverse_temperature(dense), model, color=MODEL_COLOUR, linewidth=MODEL_WIDTH, label="Arrhenius fit")
    levels, centre, low, high = geometric_summary(temperature, relaxation)
    ax.errorbar(
        inverse_temperature(levels), centre, yerr=[centre - low, high - centre],
        fmt="o", color=MEASUREMENT_COLOUR, elinewidth=ERRORBAR_WIDTH, zorder=MEASUREMENT_ZORDER, label="Measured",
    )
    barrier = coefficients[0] * BOLTZMANN_EV_PER_K
    barrier_se = np.sqrt(covariance[0, 0]) * BOLTZMANN_EV_PER_K
    ax.text(
        *ANNOTATION_ANCHOR, rf"$E_\mathrm{{a}}$ = {barrier:.3f} ± {barrier_se:.3f} eV",
        transform=ax.transAxes, ha="right", va="bottom", fontsize=mpl.rcParams["legend.fontsize"],
    )
    ax.set_yscale("log")
    ax.yaxis.set_major_formatter(FuncFormatter(lambda value, _: f"{value:g}"))
    ax.set_ylabel(r"Relaxation time, $\tau$ (ms)")
    handles, labels = ax.get_legend_handles_labels()
    ax.legend(handles[::-1], labels[::-1], loc="upper left")


def plot_residuals(ax, temperature, relaxation, coefficients, covariance) -> None:
    model, _, _ = model_band(coefficients, covariance, temperature)
    residual = PERCENT * (relaxation / model - 1.0)
    ax.axhline(0.0, color=MODEL_COLOUR, linewidth=REFERENCE_WIDTH, linestyle=REFERENCE_DASH)
    ax.plot(
        inverse_temperature(temperature), residual, linestyle="none", marker="o",
        markersize=RESIDUAL_MARKER_SIZE, color=MEASUREMENT_COLOUR, alpha=RESIDUAL_ALPHA, markeredgewidth=0,
    )
    ax.set_ylim(-RESIDUAL_LIMIT_PERCENT, RESIDUAL_LIMIT_PERCENT)
    ax.yaxis.set_major_locator(MultipleLocator(RESIDUAL_TICK_PERCENT))
    ax.set_ylabel("Residual (%)")
    ax.xaxis.set_major_locator(MultipleLocator(INVERSE_TEMPERATURE_TICK))
    ax.set_xlabel(r"Inverse temperature, 1000/$T$ (K$^{-1}$)")


def main() -> None:
    if not DATA_PATH.exists():
        simulate_measurements(DATA_PATH)
    temperature, relaxation = load_measurements(DATA_PATH)
    coefficients, covariance = fit_arrhenius(temperature, relaxation)
    fig, (fit_ax, residual_ax) = figkit.new_figure(
        VENUE, SPAN, HEIGHT_MM, nrows=2, sharex=True, gridspec_kw={"height_ratios": PANEL_HEIGHT_RATIOS},
    )
    plot_fit(fit_ax, temperature, relaxation, coefficients, covariance)
    plot_residuals(residual_ax, temperature, relaxation, coefficients, covariance)
    figkit.label_panels(fig, [fit_ax, residual_ax], VENUE)
    issues = figkit.check(fig, VENUE, SPAN)
    print("\n".join(str(issue) for issue in issues) or "figkit.check: no issues")
    for path in figkit.save(fig, OUTPUT_STEM, VENUE, SPAN):
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
