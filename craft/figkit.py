import re
import string
from dataclasses import dataclass
from itertools import combinations
from pathlib import Path

import matplotlib as mpl
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.category import StrCategoryConverter
from matplotlib.cm import ScalarMappable
from matplotlib.collections import LineCollection
from matplotlib.colors import to_hex
from matplotlib.text import Text
from matplotlib.transforms import Bbox, ScaledTranslation

STYLE_PATH = Path(__file__).with_name("science.mplstyle")
MM_PER_INCH = 25.4
POINTS_PER_INCH = 72.0
PREVIEW_DPI = 600
EMBEDDABLE_FONTTYPE = 42
WIDTH_TOLERANCE_MM = 1.0
SIZE_TOLERANCE_PT = 0.05
OVERLAP_TOLERANCE_PT = 0.5
MIN_LINE_PT = 0.5
TICK_EDGE_TOLERANCE = 1e-9
QUOTE_LIMIT = 4
PANEL_LABEL_GID = "figkit-panel-label"
COLORBAR_AXES_LABEL = "<colorbar>"
PANEL_LABEL_RAISE_PT = 2.0
PANEL_LAYOUT_PASSES = 3
PANEL_GRID_DECIMALS = 3
PDF_METADATA = {"Creator": None, "Producer": None, "CreationDate": None}
PNG_METADATA = {"Software": None}
TYPE3_MARKER = b"/Type3"
APPROVED_TYPEFACES = frozenset({"Arial", "Helvetica", "Liberation Sans"})
RAINBOW_COLORMAPS = frozenset({
    "jet", "rainbow", "gist_rainbow", "hsv", "turbo", "nipy_spectral",
    "gist_ncar", "gist_stern", "prism", "flag", "brg", "gnuplot2",
})
DEFAULT_MATPLOTLIB_CYCLE = frozenset({
    "#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd",
    "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf",
})
DIMENSIONLESS_TERMS = frozenset({
    "count", "counts", "number", "fraction", "probability", "ratio", "rank",
    "index", "relative", "normalized", "normalised", "score", "coefficient",
    "correlation", "fold", "efficiency", "step", "steps", "epoch", "epochs",
    "iteration", "iterations", "layer", "layers",
})
UNIT_PATTERN = re.compile(r"\([^)]*\)|\[[^\]]*\]|\s/\s")
LABEL_NOISE_PATTERN = re.compile(r"\([^)]*\)|\[[^\]]*\]|[$\\{}^_]")
WORD_PATTERN = re.compile(r"[a-z]+")
TICK_NOISE_PATTERN = re.compile(r"\\mathdefault|\\times|[${}\\\s]")
NUMERIC_TICK_PATTERN = re.compile(r"[-+0-9.eE^\u00d7%]*[0-9][-+0-9.eE^\u00d7%]*")
BLANK_LINESTYLES = frozenset({"None", "none", "", " "})


@dataclass(frozen=True)
class Venue:
    spans_mm: dict[str, float]
    max_height_mm: float | None
    label_pt: float
    tick_pt: float
    min_text_pt: float
    max_text_pt: float | None
    panel_pt: float
    panel_template: str
    panel_uppercase: bool
    panel_bold: bool
    boxed_axes: bool = False


VENUES = {
    "nature": Venue(
        spans_mm={"single": 89.0, "onehalf": 120.0, "double": 183.0}, max_height_mm=170.0,
        label_pt=7.0, tick_pt=6.0, min_text_pt=5.0, max_text_pt=7.0,
        panel_pt=8.0, panel_template="{}", panel_uppercase=False, panel_bold=True,
    ),
    "science": Venue(
        spans_mm={"single": 57.0, "double": 121.0, "triple": 184.0}, max_height_mm=None,
        label_pt=7.0, tick_pt=6.0, min_text_pt=5.0, max_text_pt=None,
        panel_pt=10.0, panel_template="{}", panel_uppercase=True, panel_bold=True,
    ),
    "cell": Venue(
        spans_mm={"single": 85.0, "onehalf": 114.0, "double": 174.0}, max_height_mm=200.0,
        label_pt=7.0, tick_pt=6.0, min_text_pt=6.0, max_text_pt=8.0,
        panel_pt=9.0, panel_template="{}", panel_uppercase=True, panel_bold=True,
    ),
    "aps": Venue(
        spans_mm={"single": 86.0, "double": 178.0}, max_height_mm=None,
        label_pt=9.0, tick_pt=8.0, min_text_pt=8.0, max_text_pt=None,
        panel_pt=9.0, panel_template="({})", panel_uppercase=False, panel_bold=False,
        boxed_axes=True,
    ),
    "ieee": Venue(
        spans_mm={"single": 88.9, "double": 182.0}, max_height_mm=220.0,
        label_pt=9.0, tick_pt=8.0, min_text_pt=8.0, max_text_pt=None,
        panel_pt=9.0, panel_template="({})", panel_uppercase=False, panel_bold=False,
    ),
    "neurips": Venue(
        spans_mm={"half": 67.1, "full": 139.7}, max_height_mm=228.6,
        label_pt=8.0, tick_pt=7.0, min_text_pt=6.0, max_text_pt=None,
        panel_pt=9.0, panel_template="{}", panel_uppercase=False, panel_bold=True,
    ),
    "icml": Venue(
        spans_mm={"single": 82.6, "double": 171.5}, max_height_mm=228.6,
        label_pt=8.0, tick_pt=7.0, min_text_pt=6.0, max_text_pt=None,
        panel_pt=9.0, panel_template="{}", panel_uppercase=False, panel_bold=True,
    ),
    "arxiv": Venue(
        spans_mm={"half": 79.2, "full": 165.1}, max_height_mm=228.6,
        label_pt=8.0, tick_pt=7.0, min_text_pt=6.0, max_text_pt=None,
        panel_pt=9.0, panel_template="{}", panel_uppercase=False, panel_bold=True,
    ),
}


@dataclass(frozen=True)
class Issue:
    rule: str
    message: str

    def __str__(self) -> str:
        return f"[{self.rule}] {self.message}"


class FigureCheckError(RuntimeError):
    def __init__(self, issues: list[Issue]):
        super().__init__("figure failed figkit.check:\n" + "\n".join(str(issue) for issue in issues))
        self.issues = issues


def setup(venue_name: str) -> Venue:
    venue = VENUES[venue_name]
    plt.style.use(STYLE_PATH)
    mpl.rcParams.update({
        "font.size": venue.label_pt,
        "axes.labelsize": venue.label_pt,
        "xtick.labelsize": venue.tick_pt,
        "ytick.labelsize": venue.tick_pt,
        "legend.fontsize": venue.tick_pt,
        "legend.title_fontsize": venue.tick_pt,
    })
    if venue.boxed_axes:
        mpl.rcParams.update({
            "axes.spines.top": True, "axes.spines.right": True,
            "xtick.top": True, "ytick.right": True,
            "xtick.direction": "in", "ytick.direction": "in",
        })
    return venue


def span_width_mm(venue_name: str, span: str | float) -> float:
    if not isinstance(span, str):
        return float(span)
    spans = VENUES[venue_name].spans_mm
    if span not in spans:
        raise ValueError(f"{venue_name} spans are {sorted(spans)}, not {span!r}")
    return spans[span]


def figsize_inches(venue_name: str, span: str | float, height_mm: float) -> tuple[float, float]:
    return span_width_mm(venue_name, span) / MM_PER_INCH, height_mm / MM_PER_INCH


def new_figure(venue_name: str, span: str | float, height_mm: float, **subplots_options):
    setup(venue_name)
    return plt.subplots(figsize=figsize_inches(venue_name, span, height_mm), **subplots_options)


def label_panels(fig, axes, venue_name: str) -> None:
    venue = VENUES[venue_name]
    axes = list(np.ravel(axes))
    labels = [
        ax.text(
            0.0, 1.0, venue.panel_template.format(letter.upper() if venue.panel_uppercase else letter),
            transform=ax.transAxes, fontsize=venue.panel_pt, fontweight="bold" if venue.panel_bold else "normal",
            ha="left", va="bottom", gid=PANEL_LABEL_GID,
        )
        for letter, ax in zip(string.ascii_lowercase, axes)
    ]
    for _ in range(PANEL_LAYOUT_PASSES):
        _place_panel_labels(fig, axes, labels)


def _place_panel_labels(fig, axes, labels) -> None:
    renderer = _render(fig)
    frames = [ax.get_window_extent(renderer) for ax in axes]
    left_by_column: dict = {}
    top_by_row: dict = {}
    for ax, frame in zip(axes, frames):
        extent = _panel_extent(ax, renderer)
        _keep(left_by_column, _column_key(ax), extent.x0, min)
        _keep(top_by_row, _row_key(ax), max(frame.y1, extent.y1), max)
    for ax, frame, label in zip(axes, frames, labels):
        shift = ScaledTranslation(
            (left_by_column[_column_key(ax)] - frame.x0) / fig.dpi,
            (top_by_row[_row_key(ax)] - frame.y1) / fig.dpi + PANEL_LABEL_RAISE_PT / POINTS_PER_INCH,
            fig.dpi_scale_trans,
        )
        label.set_transform(ax.transAxes + shift)


def save(fig, stem: str | Path, venue_name: str, span: str | float | None = None) -> tuple[Path, Path]:
    issues = check(fig, venue_name, span)
    if issues:
        raise FigureCheckError(issues)
    stem = Path(stem)
    pdf_path = stem.parent / f"{stem.name}.pdf"
    png_path = stem.parent / f"{stem.name}.png"
    fig.savefig(pdf_path, metadata=PDF_METADATA)
    fig.savefig(png_path, dpi=PREVIEW_DPI, metadata=PNG_METADATA)
    if TYPE3_MARKER in pdf_path.read_bytes():
        raise FigureCheckError([Issue("font-embedding", f"{pdf_path.name} contains Type 3 fonts; set pdf.fonttype 42")])
    return pdf_path, png_path


def check(fig, venue_name: str, span: str | float | None = None) -> list[Issue]:
    venue = VENUES[venue_name]
    renderer = _render(fig)
    target_mm, issues = _check_size(fig, venue_name, span)
    scale = target_mm / (fig.get_figwidth() * MM_PER_INCH)
    texts = _drawn_texts(fig)
    issues += _check_text_sizes(texts, venue, scale)
    issues += _check_typeface(texts)
    issues += _check_overlaps(texts, fig, renderer)
    issues += _check_titles(fig)
    issues += _check_legends(fig)
    issues += _check_colormaps(fig)
    issues += _check_axis_labels(fig)
    issues += _check_offset_text(fig)
    issues += _check_line_widths(fig, scale)
    issues += _check_default_style(fig)
    issues += _check_code_names(texts)
    issues += _check_unnamed_ticks(fig)
    return issues


def _panel_extent(ax, renderer) -> Bbox:
    others = [artist for artist in ax.get_default_bbox_extra_artists() if artist.get_gid() != PANEL_LABEL_GID]
    boxes = [ax.get_tightbbox(renderer, bbox_extra_artists=others)]
    if ax.yaxis.label.get_visible() and ax.yaxis.label.get_text().strip():
        boxes.append(ax.yaxis.label.get_window_extent(renderer))
    return Bbox.union(boxes)


def _render(fig):
    fig.canvas.draw()
    return fig.canvas.get_renderer()


def _column_key(ax):
    spec = ax.get_subplotspec()
    return spec.colspan.start if spec is not None else round(ax.get_position().x0, PANEL_GRID_DECIMALS)


def _row_key(ax):
    spec = ax.get_subplotspec()
    return spec.rowspan.start if spec is not None else round(ax.get_position().y1, PANEL_GRID_DECIMALS)


def _keep(mapping: dict, key, value: float, reducer) -> None:
    mapping[key] = reducer(mapping[key], value) if key in mapping else value


def _panel_name(ax, index: int) -> str:
    if ax.get_label() == COLORBAR_AXES_LABEL:
        return f"colour bar (axes {index + 1})"
    label = next((text.get_text() for text in ax.texts if text.get_gid() == PANEL_LABEL_GID), None)
    return f"panel {label}" if label else f"axes {index + 1}"


def _quote(texts) -> str:
    distinct = list(dict.fromkeys(text.get_text() for text in texts))
    return ", ".join(repr(value) for value in distinct[:QUOTE_LIMIT])


def _normalized(label: str) -> str:
    return " ".join(LABEL_NOISE_PATTERN.sub("", label).lower().split())


def _tick_labels_in_view(axis) -> list:
    low, high = sorted(axis.get_view_interval())
    margin = (high - low) * TICK_EDGE_TOLERANCE
    major = axis.get_majorticklocs()
    minor = axis.get_minorticklocs()
    pairs = [*zip(axis.get_major_ticks(len(major)), major), *zip(axis.get_minor_ticks(len(minor)), minor)]
    return [
        label for tick, location in pairs if low - margin <= location <= high + margin
        for label in (tick.label1, tick.label2) if label.get_visible()
    ]


def _axes_texts(ax) -> list:
    texts = [child for child in ax.get_children() if isinstance(child, Text)]
    if ax.get_legend() is not None:
        texts += [*ax.get_legend().get_texts(), ax.get_legend().get_title()]
    if ax.axison:
        for axis in (ax.xaxis, ax.yaxis):
            if axis.get_visible():
                texts += [axis.label, axis.get_offset_text(), *_tick_labels_in_view(axis)]
    return texts


def _drawn_texts(fig) -> list:
    texts = list(fig.texts)
    for legend in fig.legends:
        texts += [*legend.get_texts(), legend.get_title()]
    for ax in fig.axes:
        if ax.get_visible():
            texts += _axes_texts(ax)
    return [text for text in texts if text.get_visible() and text.get_text().strip()]


def _check_size(fig, venue_name: str, span: str | float | None) -> tuple[float, list[Issue]]:
    venue = VENUES[venue_name]
    width = fig.get_figwidth() * MM_PER_INCH
    printed_height = fig.get_figheight() * MM_PER_INCH
    if span is None:
        target = min(venue.spans_mm.values(), key=lambda candidate: abs(candidate - width))
    else:
        target = span_width_mm(venue_name, span)
    printed_height *= target / width
    issues = []
    if abs(target - width) > WIDTH_TOLERANCE_MM:
        issues.append(Issue("size", (
            f"figure is {width:.1f} mm wide but prints at {target:.1f} mm, which scales every font and line "
            f"by {target / width:.2f}; build it at print width with figkit.new_figure"
        )))
    if venue.max_height_mm is not None and printed_height > venue.max_height_mm:
        issues.append(Issue("size", f"figure prints {printed_height:.0f} mm tall; {venue_name} allows {venue.max_height_mm:.0f} mm"))
    return target, issues


def _check_text_sizes(texts, venue: Venue, scale: float) -> list[Issue]:
    small = [text for text in texts if text.get_fontsize() * scale < venue.min_text_pt - SIZE_TOLERANCE_PT]
    large = [
        text for text in texts
        if venue.max_text_pt is not None and text.get_gid() != PANEL_LABEL_GID
        and text.get_fontsize() * scale > venue.max_text_pt + SIZE_TOLERANCE_PT
    ]
    issues = []
    if small:
        smallest = min(text.get_fontsize() for text in small) * scale
        issues.append(Issue("font-size", (
            f"{len(small)} text(s) print below {venue.min_text_pt:g} pt (smallest {smallest:.1f} pt): {_quote(small)}"
        )))
    if large:
        largest = max(text.get_fontsize() for text in large) * scale
        issues.append(Issue("font-size", (
            f"{len(large)} text(s) print above {venue.max_text_pt:g} pt (largest {largest:.1f} pt): {_quote(large)}"
        )))
    return issues


def _check_typeface(texts) -> list[Issue]:
    foreign = sorted({text.get_fontname() for text in texts} - APPROVED_TYPEFACES)
    issues = []
    if foreign:
        issues.append(Issue("typeface", (
            f"text resolves to {', '.join(foreign)}; install Arial or Liberation Sans (apt install fonts-liberation) "
            "and clear the matplotlib font cache"
        )))
    if mpl.rcParams["pdf.fonttype"] != EMBEDDABLE_FONTTYPE:
        issues.append(Issue("font-embedding", f"pdf.fonttype is {mpl.rcParams['pdf.fonttype']}; set 42 so fonts embed as TrueType"))
    return issues


def _check_overlaps(texts, fig, renderer) -> list[Issue]:
    tolerance = OVERLAP_TOLERANCE_PT * fig.dpi / POINTS_PER_INCH
    boxes = [(text, text.get_window_extent(renderer)) for text in texts]
    issues = []
    for (first, first_box), (second, second_box) in combinations(boxes, 2):
        width = min(first_box.x1, second_box.x1) - max(first_box.x0, second_box.x0)
        height = min(first_box.y1, second_box.y1) - max(first_box.y0, second_box.y0)
        if width > tolerance and height > tolerance:
            issues.append(Issue("overlap", f"{first.get_text()!r} overlaps {second.get_text()!r}"))
    canvas = fig.bbox
    for text, box in boxes:
        if min(box.x0 - canvas.x0, box.y0 - canvas.y0, canvas.x1 - box.x1, canvas.y1 - box.y1) < -tolerance:
            issues.append(Issue("clipped", f"{text.get_text()!r} runs past the figure edge"))
    return issues


CODE_NAME = re.compile(r"\b[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+\b")
MATH = re.compile(r"\$[^$]*\$")


def _check_code_names(texts) -> list[Issue]:
    issues = []
    for text in texts:
        found = CODE_NAME.search(MATH.sub("", text.get_text()))
        if found:
            issues.append(Issue("code-name", (
                f"{found.group(0)!r} is a name from the code, not from the paper: "
                "write what it is in the words of the text, such as \"MgO, edge dislocation along [100]\""
            )))
    return issues


def _has_names(ax, axis_name: str) -> bool:
    axis = ax.xaxis if axis_name == "x" else ax.yaxis
    if not ax.axison or not axis.get_visible():
        return True
    if axis.label.get_text().strip():
        return True
    labels = [label.get_text().strip() for label in _tick_labels_in_view(axis)]
    return not axis.get_majorticklocs().size or any(labels)


def _check_unnamed_ticks(fig) -> list[Issue]:
    issues = []
    for index, ax in enumerate(fig.axes):
        for axis_name, siblings in (("x", ax.get_shared_x_axes()), ("y", ax.get_shared_y_axes())):
            group = siblings.get_siblings(ax)
            if all(not _has_names(other, axis_name) for other in group) and not _has_names(ax, axis_name):
                issues.append(Issue("unnamed-ticks", (
                    f"{_panel_name(ax, index)} has {axis_name} ticks that no label names: "
                    "name every row or column, or remove the ticks"
                )))
    return issues


def _check_titles(fig) -> list[Issue]:
    issues = []
    if fig.get_suptitle():
        issues.append(Issue("title", f"figure title {fig.get_suptitle()!r}: move it into the caption's first sentence"))
    for index, ax in enumerate(fig.axes):
        for location in ("left", "center", "right"):
            if ax.get_title(location):
                issues.append(Issue("title", (
                    f"{_panel_name(ax, index)} has the title {ax.get_title(location)!r}: delete it; "
                    "the caption carries the title and the panel label names the panel"
                )))
    return issues


def _check_legends(fig) -> list[Issue]:
    every_label = {_normalized(label) for ax in fig.axes for label in (ax.get_xlabel(), ax.get_ylabel())}
    pairs = [(legend, every_label) for legend in fig.legends]
    pairs += [
        (ax.get_legend(), {_normalized(ax.get_xlabel()), _normalized(ax.get_ylabel())})
        for ax in fig.axes if ax.get_legend() is not None
    ]
    issues = []
    for legend, axis_labels in pairs:
        entries = [text.get_text() for text in legend.get_texts()]
        if len(entries) == 1:
            issues.append(Issue("legend", (
                f"legend with the single entry {entries[0]!r}: delete it and let the axis label and caption name the series"
            )))
        repeated = [entry for entry in [*entries, legend.get_title().get_text()] if entry and _normalized(entry) in axis_labels - {""}]
        if repeated:
            issues.append(Issue("legend", f"legend text {repeated} repeats an axis label; name what distinguishes the series instead"))
    return issues


def _check_colormaps(fig) -> list[Issue]:
    mappables = fig.findobj(lambda artist: isinstance(artist, ScalarMappable))
    names = {mappable.get_cmap().name for mappable in mappables if mappable.get_array() is not None}
    return [
        Issue("colormap", (
            f"colormap {name!r} has non-monotonic lightness and fails colour-vision deficiency; use viridis or "
            "cividis for magnitude, a diverging map centred on a meaningful zero for signed data, twilight for phase"
        ))
        for name in sorted(names) if name.removesuffix("_r").lower() in RAINBOW_COLORMAPS
    ]


def _is_numeric_tick(text: str) -> bool:
    return NUMERIC_TICK_PATTERN.fullmatch(TICK_NOISE_PATTERN.sub("", text).replace("\u2212", "-")) is not None


def _is_categorical(axis) -> bool:
    if isinstance(axis.get_converter(), StrCategoryConverter):
        return True
    return not all(_is_numeric_tick(label.get_text()) for label in _tick_labels_in_view(axis) if label.get_text().strip())


def _is_dimensionless(label: str) -> bool:
    return any(word in DIMENSIONLESS_TERMS for word in WORD_PATTERN.findall(label.lower()))


def _check_axis_label(axis, where: str) -> list[Issue]:
    if not axis.get_visible() or not any(label.get_text().strip() for label in _tick_labels_in_view(axis)):
        return []
    if _is_categorical(axis):
        return []
    label = axis.get_label_text()
    if not label.strip():
        return [Issue("axis-label", f"{where} has tick labels but no label; write 'Quantity (unit)'")]
    if UNIT_PATTERN.search(label) or _is_dimensionless(label):
        return []
    return [Issue("unit", f"{where} label {label!r} has no unit; write 'Quantity (unit)' or name the dimensionless quantity")]


def _check_axis_labels(fig) -> list[Issue]:
    issues = []
    for index, ax in enumerate(fig.axes):
        if ax.get_visible() and ax.axison and ax.name != "3d":
            issues += _check_axis_label(ax.xaxis, f"x axis of {_panel_name(ax, index)}")
            issues += _check_axis_label(ax.yaxis, f"y axis of {_panel_name(ax, index)}")
    return issues


def _check_offset_text(fig) -> list[Issue]:
    return [
        Issue("offset", (
            f"{_panel_name(ax, index)} shows the axis multiplier {axis.get_offset_text().get_text()!r} in the corner; "
            "rescale the data and put the factor in the unit, e.g. 'Counts (10^3)'"
        ))
        for index, ax in enumerate(fig.axes) if ax.axison
        for axis in (ax.xaxis, ax.yaxis)
        if axis.get_visible() and axis.get_offset_text().get_visible() and axis.get_offset_text().get_text().strip()
    ]


def _stroke_widths(ax) -> list[float]:
    widths = [spine.get_linewidth() for spine in ax.spines.values() if spine.get_visible()]
    widths += [line.get_linewidth() for line in ax.get_lines() if line.get_visible() and line.get_linestyle() not in BLANK_LINESTYLES]
    widths += [
        float(width) for collection in ax.collections
        if isinstance(collection, LineCollection) and collection.get_visible() and collection.get_segments()
        for width in collection.get_linewidths()
    ]
    for axis in (ax.xaxis, ax.yaxis):
        ticks = axis.get_major_ticks()
        if ax.axison and axis.get_visible() and ticks and ticks[0].tick1line.get_visible():
            widths.append(ticks[0].tick1line.get_markeredgewidth())
    return widths


def _check_line_widths(fig, scale: float) -> list[Issue]:
    thin = [width * scale for ax in fig.axes for width in _stroke_widths(ax) if 0 < width * scale < MIN_LINE_PT - SIZE_TOLERANCE_PT]
    if not thin:
        return []
    return [Issue("line-weight", f"{len(thin)} stroke(s) print at {min(thin):.2f} pt; strokes must be at least {MIN_LINE_PT:g} pt at print size")]


def _mark_colours(ax) -> set[str]:
    colours = {to_hex(line.get_color()) for line in ax.get_lines()}
    colours |= {to_hex(colour) for collection in ax.collections for colour in collection.get_facecolors()}
    colours |= {to_hex(patch.get_facecolor()) for patch in ax.patches}
    return colours


def _check_default_style(fig) -> list[Issue]:
    issues = []
    default_colours = sorted(set().union(*(_mark_colours(ax) for ax in fig.axes)) & DEFAULT_MATPLOTLIB_CYCLE)
    if default_colours:
        issues.append(Issue("style", f"default matplotlib colours {default_colours}: call figkit.setup and use the Okabe-Ito cycle"))
    issues += [
        Issue("3d", f"{_panel_name(ax, index)} is a 3D axes: show the third variable as colour, small multiples or contours")
        for index, ax in enumerate(fig.axes) if ax.name == "3d"
    ]
    return issues
