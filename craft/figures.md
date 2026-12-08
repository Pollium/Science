# Figure standard

The rules every figure in a Pollium Science paper follows: data plots, multi-panel results figures,
schematics and images, for research and methods papers, on the arXiv template by default and on
Nature, Science, Cell, APS (REVTeX), IEEE, NeurIPS and ICML templates when the paper targets them.
`science.mplstyle` sets the defaults, `figkit.py` sizes, labels, checks and saves, and
`samples/figure_demo.py` is the reference figure. Prose in captions also follows `writing.md`.

The failure this file targets is not a figure that is wrong. It is a figure that is correct and
still reads as generated: an 8 × 6 inch chart dropped into a 3.35 inch column, where tick labels
print at 4.2 pt, legends sit on the data and titles clip (chart-plot, 2026); multi-panel layouts with
overlapping elements and obscured axis labels, which PlotCraft reports across 23 models once a
figure has several panels; a title inside every panel repeating the y label; a bar of means with SEM
whiskers hiding eight data points; a jet colour map whose uneven lightness distorts the data by more
than 7% of its range (Crameri et al. 2020); and, at the far end, generated images presented as
schematics or data, like the Midjourney figures that got a *Frontiers* paper retracted three days
after publication in 2024. Journals now say so in their policies. Nature does not permit generative
AI in figures at all, the *Science* journals require explicit editor permission, Elsevier allows it
only for explanatory diagrams disclosed in the caption and never for anything derived from data, and
Springer Nature's 2026 framework puts photorealistic generated imagery in its red tier.

**How to read this.** Part 0 is the contract. Apply it to every figure. Parts 1–5 are lookup
tables: venue specifications, which chart answers which question, palettes with hex values, what
every uncertainty mark must declare, and the typographic defaults. Part 6 is the caption standard,
Part 7 is the tooling, and Part 8 is the QA pass a reviewing agent runs before a figure enters the
paper. Sources are at the end.

> Agents stop following rule files reliably past roughly 200 lines or 15 directives in the core.
> Part 0 is 16 rules and stays that way. New material goes into the tables, never into Part 0.

---

## Part 0 — The contract

### 1. A data figure is a program over data. Never a generated image, never a hand edit.

Every figure is a script in the workspace, `figures/<name>.py`, that reads data files the analysis
wrote (CSV, Parquet, NPZ, HDF5) and writes `<name>.pdf` and `<name>.png` through `figkit.save`.
`figkit.save` strips timestamps, so rerunning the script reproduces both files byte for byte and a
changed hash means changed data or code. If a number the figure needs is not in a data file, the
analysis that produces it runs first. No image-generation model is ever used for a plot, a
micrograph, a spectrum, a map, a gel, a schematic, an icon or anything that says "this is what we
observed". Schematics are drawn from code too (matplotlib patches and arrows, TikZ), with real text
in the figure typeface. Nothing is retouched in an editor after export.

### 2. Write the claim before the plot, then choose the chart from the question.

Write the caption's first sentence before any plotting code: one finding, stated as a claim. Then
pick the encoding from Part 2 by the comparison the reader must make, and put the things being
compared on a common, aligned scale. Position on a common scale is read most accurately, followed by
length, angle, area, volume and colour saturation, in that order (Cleveland & McGill 1984). If you
cannot write one claim, the material is two figures, or a table.

### 3. Build at print size in the venue's width. Never let LaTeX rescale a figure.

Create the figure with `figkit.new_figure(venue, span, height_mm)`, which sets the venue's sizes and
the exact physical width from Part 1. Include it with `\includegraphics{figures/name.pdf}` at its
natural size, or with `width=` equal to the width it was built at. Every rescale changes every font
and line weight, so a 162 mm figure placed in an 89 mm column prints its 10 pt labels at 5.5 pt and
its 0.3 pt lines at 0.16 pt. When a template is not in Part 1, measure it with
`\typeout{COLUMNWIDTH=\the\columnwidth}` and pass the width in millimetres as the span.

### 4. One sans-serif typeface, the venue's sizes, two sizes plus panel labels.

Arial or Helvetica, and Liberation Sans in Ubuntu containers (metric-compatible with Arial,
`apt install fonts-liberation`). Axis labels at the venue label size, tick labels, legend entries
and annotations one point smaller, panel labels per venue (Part 1). Nothing prints below the venue
minimum, and nothing in a Nature figure above 7 pt except panel labels. Sentence case ("Relaxation
time (ms)"), italics only for variables as they appear in the text, black text, no bold except
panel labels. Fonts embed as TrueType (`pdf.fonttype 42`), never outlined, never Type 3.

### 5. No titles inside panels. The caption carries the title, the panel label names the panel.

Delete every `ax.set_title` and `fig.suptitle`. ICML says "do not include a title inside the
figure", APS says text belongs in the caption, and Wilke puts the figure title as the first element
of the caption. Label panels with `figkit.label_panels`, which applies the venue convention (bold
lowercase **a** for Nature, NeurIPS, ICML and arXiv, bold uppercase **A** for Science and Cell,
(a) for APS and IEEE) and aligns labels by grid row and column. When small multiples need a tag for
the condition each shows, put a short annotation at tick size in an empty corner of the panel.

### 6. Every axis says what it measures and in what unit, with ticks a reader can read.

Write axis labels as "Quantity (unit)", with the unit in parentheses (Nature, APS). Put scale
factors in the unit, "Counts (10³)" or "Time (ms)", never as a ×10ⁿ multiplier in the axis corner.
Use 3–6 ticks at round values, integers where possible (APS). Name dimensionless quantities
explicitly ("Fraction of runs", "Accuracy (%)"). Category axes whose tick labels explain themselves
may drop the axis title. Long category names go on the y axis of a horizontal chart, never on
rotated x tick labels.

### 7. Show the data, not only its summary.

With fewer than about 20 values per group, plot every value (a strip or beeswarm plot) and put the
mean or median with its interval beside it. With more, use a Tukey box plot or a violin with
quartiles, with the points overlaid where they stay legible, or a histogram or ECDF for a single
distribution. Bars encode amounts that start at zero, such as counts. Never draw a bar of means with
SEM whiskers (the "dynamite plunger"). Many different distributions produce the same bar
(Weissgerber et al. 2015), so a reader cannot check a claim the figure hides. Fits show the data
points, the model and a residual panel underneath on a shared x axis.

### 8. Every uncertainty mark declares what it is, over what, with what n.

For every error bar, band, box and ± in a figure, the caption states the statistic (s.d., s.e.m.,
95% CI and how it was computed), the exact n, what n counts (independent samples, runs or seeds,
never technical repeats of one sample) and what varied between them (Part 4). Prefer s.d. to show
spread and a 95% CI to show the precision of an estimate. Do not let overlap of bars stand in for a
test. Compute the interval of the difference, name the test, and give exact P values.

### 9. Colour encodes data, survives colour-vision deficiency and greyscale, and is never jet.

Categories use the Okabe-Ito cycle the style sets, at most about seven hues, after which direct
labels or small multiples take over. Magnitudes use viridis, cividis or batlow. Signed data use a
diverging map centred on a meaningful zero, phases a cyclic map. Never jet, rainbow, turbo or hsv
for ordered data, and never red against green as the only contrast. Give series that must be told
apart in print a second channel (marker shape or line style). Use one accent hue for the result the
claim is about and grey for context, and give each condition the same colour in every figure of the
paper.

### 10. Label series directly. A legend is the fallback, and it never repeats an axis label.

Put a short black text label next to each line end or cluster, at tick size, with a thin keyline if
it cannot sit close (Nature asks for keys and keylines instead of coloured text or colour names in
the caption). Use a legend when two or more series cannot be labelled without collisions, frameless,
inside an empty region of the plot, entries ordered as the series appear in the data. Never a
legend with one entry, never an entry equal to the axis label, and one shared legend when several
panels use the same encoding.

### 11. Erase ink that carries no data.

No background grid (Nature lists it under "avoid"), no panel shading, drop shadows, gradients,
patterns, frames around legends, clip art or decorative icons (Tufte's chartjunk). Axes are open, L
shaped, with outward ticks. APS figures use the physics convention of a closed box with inward ticks
on all four sides, which figkit sets for `aps`. 3D only for objects that are 3D (a molecular
structure, a surface), and otherwise colour, contours or small multiples (Wilke, "Don't go 3D"). Two
quantities with different units on one x go in two stacked panels sharing x, never on twin y axes.

### 12. Panels align, share scales, read in order and speak one visual language.

Panels run a, b, c left to right and top to bottom, axes are aligned (constrained layout, shared
axes), and small multiples share axis ranges, or the caption says they do not. Things the reader
compares sit next to each other on the same scale. Panel sizes follow their content, with as little
white space as the labels allow. The same marker means the same kind of data and the same colour the
same condition across every panel and figure. Data lines are 0.75–1 pt and axes 0.6 pt at print
size, and nothing is thinner than 0.5 pt.

### 13. Vector out. Raster only where the data are pixels.

Save PDF with editable text and embedded TrueType fonts. The 600 dpi PNG is a preview for review,
never the file the paper includes. Micrographs, photographs, heatmaps with more than about 10⁵ cells
and scatters with more than about 10⁵ points rasterize only that artist (`rasterized=True`) at no
less than 300 dpi at print size (Cell asks 1000 dpi for line art), so axes and text stay vector.
Colour is RGB. Never upsample an image to meet a resolution.

### 14. Images are evidence. Adjust globally, mark every splice, keep the originals.

For any image of a sample, apply adjustments to the whole image and equally to its controls, never
clone, heal, erase or use content-aware or generative fill, demarcate and state every splice, use a
scale bar on a separate vector layer instead of a magnification factor, and keep the uncropped
originals in the workspace (Nature, Cell, Elsevier). Disclose any AI tool used on a figure where the
venue asks: APS in the caption, IEEE in the acknowledgments, *Science* in the cover letter and the
acknowledgments or methods, Elsevier in the caption and the AI declaration.

### 15. The caption is prose that tells the reader what to see.

The first sentence states the finding. Then, panel by panel, what is plotted against what and which
marks are data and which are model, then every encoding the figure does not define itself, then the
statistics, then where the data came from. A caption is not a list of labels (Part 6).

### 16. No figure enters the paper until `figkit.check` is clean and a second agent has passed it.

`figkit.save` refuses to write a figure that fails `check`. A reviewing agent that did not make the
figure then runs Part 8 on the PNG at print size and on the compiled PDF page. Fix a failure by
changing the figure, never by loosening `check`, catching its exception or saving around it. After
three failed attempts at the same issue, stop and report what you tried and what you see.

---

## Part 1 — Venue specifications

What each venue asks at final print size, and what figkit uses. When an official source states a
range, figkit picks inside it. Where it states nothing, the house value is marked *house*.

| Venue (`figkit` key) | Widths, mm (span names) | Max height | Typeface | Text at print | Panel labels | Lines | Files and raster |
|---|---|---|---|---|---|---|---|
| Nature (`nature`) | 89 `single`, 120–136 `onehalf` (figkit 120), 183 `double` | 170 mm (room for the legend) | Arial or Helvetica, same in every figure | 5–7 pt; figkit 7 labels, 6 ticks | 8 pt bold upright lowercase **a** | 0.25–1 pt | Editable vector .ai, .eps, .pdf; not .jpg, .tif, .png for main figures; images ≥ 300 dpi, 450 dpi best; RGB; ≤ 50 MB |
| *Science* (`science`) | 57 `single`, 121 `double`, 184 `triple` | not stated | Helvetica (sans-serif) | about 7 pt, never below 5 pt; figkit 7 / 6 | 10 pt bold uppercase **A**, top left | 0.28 pt minimum (2022 guide); figkit floor 0.5 | Vector .ai, .eps, .pdf; raster .tif ≥ 300 dpi at final size; no PowerPoint |
| Cell Press (`cell`) | 85 `single`, 114 `onehalf`, 174 `double` | 16.5 × 20 cm recommended | Arial only, embedded | 6–8 pt; figkit 7 / 6 | uppercase **A**; figkit 9 pt bold *house* | 0.5–1.5 pt | Final: TIFF or PDF ≤ 20 MB; 300 dpi colour, 500 dpi B&W, 1000 dpi line art; RGB; never red with green |
| APS Physical Review (`aps`) | 86 `single` (8.6 cm column), 178 `double` *house* | not stated | not prescribed; match text style | smallest capitals and numerals ≥ 2 mm, which is 8 pt in Arial (cap height 0.716 em); figkit 9 / 8 | (a), (b) | ≥ 0.5 pt (0.18 mm) | Vector; output ≥ 600 dpi; axis units in parentheses; text in the caption, not on the figure |
| IEEE (`ieee`) | 88.9 `single` (3.5 in), 182 `double` (7.16 in) | 182 × 220 mm | Helvetica, Times New Roman, Arial, Cambria or Symbol, one throughout | about 9–10 pt; figkit 9 / 8, minimum 8 | (a), (b); figkit 9 pt regular | figkit floor 0.5 *house* | PS, EPS, PDF, PNG, TIFF; fonts embedded; > 300 dpi colour and grey, > 600 dpi line art; never narrower than a column |
| NeurIPS (`neurips`) | 67.1 `half` (0.48 `\linewidth`), 139.7 `full` (5.5 in text block) | 228.6 mm text block | template body Times; figkit sans *house* | not stated; figkit 8 / 7, minimum 6 *house* | figkit 9 pt bold **a** *house* | "dark enough for reproduction"; figkit floor 0.5 | Legible printed in colour or black and white; caption after the figure |
| ICML (`icml`) | 82.6 `single` (3.25 in column), 171.5 `double` (6.75 in) | 228.6 mm | template body Times; figkit sans *house* | not stated; figkit 8 / 7, minimum 6 *house* | figkit 9 pt bold **a** *house* | ≥ 0.5 pt | No title inside the graphic; name every axis; no text on grey background; caption 9 pt below |
| arXiv, `arxiv.sty` (`arxiv`, default) | 79.2 `half` (0.48 `\linewidth`), 165.1 `full` (6.5 in text block) | 228.6 mm | body Times 10 pt, sans Helvetica; figkit sans | figkit 8 / 7, minimum 6 *house* | figkit 9 pt bold **a** *house* | figkit floor 0.5 | Vector PDF |

Notes the tables cannot carry:

- Nature's own documents disagree by 1–3 mm (89/183 on the research figure guide and final-submission
  page, 90/180 on the initial-submission page, 88/180 in the Nature Research journals' artwork
  guide). figkit uses 89/183, and in vector artwork the difference rescales nothing visibly.
- *Science*'s 2022 figure-preparation guide gives 5.5 and 12.0 cm, while the current revised-manuscript
  instructions give 5.7, 12.1 and 18.4 cm. figkit follows the current page.
- Nature Portfolio titles other than *Nature* (Nature Communications, the Nature Research journals)
  publish their own widths. Measure the template and pass millimetres.
- Size for the smallest size a journal might reduce to. Nature and *Science* both reserve the right to
  reduce figures, and IEEE enlarges figures narrower than a column.
- Two-column templates: a `single` figure goes in `figure`, a `double` one in `figure*`, placed at the
  top or bottom of the page.

---

## Part 2 — Which chart answers which question

| The reader must see… | Use | Not this | Move |
|---|---|---|---|
| How y depends on a continuous x | Points with error bars for measurements, a line for a model or a dense simulation | Bars over x bins, a spline through sparse measurements | Connect measured points only when x is ordered and sampled densely |
| Whether a model describes the data | Data, model line and confidence band, with a residual panel below on shared x | A fit with R² in the legend | Residual panel at a third to half the height of the fit panel |
| A quantity compared across a few groups (n < 20 each) | Strip or beeswarm of every value, mean or median and 95% CI beside it | Bar of means ± SEM | Jitter horizontally only, by less than a third of the group spacing |
| Distributions across groups (large n) | Tukey box plot with points, or violin with quartiles | Bars, density curves without n | State n per group under the axis or in the caption |
| One distribution | Histogram with a stated bin width, or ECDF | Kernel density with an unstated bandwidth | Choose bins from the measurement resolution, not the default 10 |
| Amounts per category (counts, totals) | Bars from zero, sorted by value unless the categories have an order | Bars on a log axis, a pie | Horizontal bars when labels are long |
| Parts of a whole | A single stacked bar or bars of percentages | Pie or donut with more than three parts | Label the parts directly |
| How two continuous variables relate | Scatter; hexbin or 2D histogram above about 5000 points | Lines joining unordered points | Add marginal distributions when they carry the claim |
| Many series against the same x | Small multiples with shared axes, each series highlighted over the others in grey | Eight coloured lines and a legend | One panel per series, same y range |
| A matrix (confusion matrix, correlations, attention) | Heatmap with a perceptual sequential map, or diverging for signed values, colour bar labelled with unit | Rainbow map, unlabelled colour bar | Print values in cells when there are fewer than about 100 |
| A scalar field on a 2D domain | Image or filled contours, viridis, cividis or batlow; diverging centred on zero; cyclic for phase | jet, contour labels everywhere | `aspect="equal"` when both axes share a unit |
| Methods compared across seeds and tasks (ML) | Per-seed points and the IQM or mean with 95% stratified-bootstrap CI; performance profiles across tasks | A bold-best table only, bars without seeds | Agarwal et al. 2021; state the number of runs and what varied |
| Training or convergence curves | Mean line with a band whose meaning the caption states, log x when steps span decades | Smoothed curves with no stated window, a band without a definition | Show the raw curve faintly under any smoothed one |
| Values spanning orders of magnitude | Log axis with decade ticks | Bars on a log axis, a broken axis | State "logarithmic axis" in the caption when it is not obvious from the ticks |
| Two quantities with different units over the same x | Two stacked panels sharing x | Twin y axes (Datawrapper) | Align the panels and drop the upper x tick labels |
| A mechanism, pipeline or apparatus | Vector schematic from code, labelled in the figure typeface, arrows that each mean one thing | Generated image, stock icons, 3D clip art | Draw only what the text refers to |

---

## Part 3 — Colour

**Okabe-Ito**, the cycle `science.mplstyle` sets, in figkit's order. The Nature research figure guide
recommends this palette (Wong 2011), and so does Wilke for qualitative scales.

| Cycle | Name | Hex | Notes |
|---|---|---|---|
| C0 | Blue | `#0072B2` | Default first series; dark enough for thin lines |
| C1 | Vermillion | `#D55E00` | Pairs with C0 for any two-way contrast |
| C2 | Bluish green | `#009E73` | |
| C3 | Orange | `#E69F00` | |
| C4 | Reddish purple | `#CC79A7` | |
| C5 | Sky blue | `#56B4E9` | Light; markers and fills, not hairlines |
| C6 | Black | `#000000` | Models, references |
| — | Yellow | `#F0E442` | Fills only, never lines or text on white |
| — | Grey | `#999999` | Context series |

**Paul Tol** schemes, colour-blind safe, for when Okabe-Ito does not fit.

| Scheme | Hex, in Tol's order | Use |
|---|---|---|
| Bright | `#4477AA` `#EE6677` `#228833` `#CCBB44` `#66CCEE` `#AA3377` `#BBBBBB` | Tol's default for lines and their labels |
| High-contrast | `#004488` `#DDAA33` `#BB5566` (with white and black) | Three series that must survive greyscale printing |
| Muted | `#CC6677` `#332288` `#DDCC77` `#117733` `#88CCEE` `#882255` `#44AA99` `#999933` `#AA4499`, missing `#DDDDDD` | Up to nine categories in a calm figure |

**Colour maps** by the kind of data.

| Data | Use | Never | Notes |
|---|---|---|---|
| Magnitude, one sign | `viridis` (style default), `cividis`, batlow | `jet`, `rainbow`, `turbo`, `hsv` | cividis is built so viewers with and without red-green deficiency read it the same (Nuñez et al. 2018); batlow is in `cmcrameri` |
| Signed, meaningful midpoint | vik or broc (`cmcrameri`), `RdBu_r`, `PuOr` | A sequential map for signed data | Centre it with `CenteredNorm` or `TwoSlopeNorm` at the physical zero |
| Cyclic (phase, angle, time of day) | `twilight`, romaO, vikO | `hsv` | |
| Many unordered categories | batlowS (`cmcrameri`) | 51 distinct hues | Past about eight categories, direct labels instead of colour (Wilke) |
| Raw image intensity | `gray`, or the channel colours with a stated mapping | False colour without a colour bar | Green with magenta instead of red with green for two channels (Nature) |

`figkit.check` rejects `jet`, `rainbow`, `gist_rainbow`, `hsv`, `turbo`, `nipy_spectral`, `gist_ncar`,
`gist_stern`, `prism`, `flag`, `brg` and `gnuplot2`, and their reversed forms. Rainbow maps loop back
on themselves, change lightness non-monotonically, spend a third of their range on yellow-green-cyan
and create boundaries the data do not have (Borland & Taylor 2007; Crameri et al. 2020; Wilke).
Up to 8% of men and 0.5% of women of Northern European ancestry have red-green colour blindness,
so a manuscript sent to three such male reviewers has a 22% chance of reaching at least one of them
(Wong 2011).

---

## Part 4 — What every uncertainty mark must declare

Error bars are meaningless if the caption does not say what they are (Cumming, Fidler & Vaux 2007,
rule 1), and n must be stated and must count independent results (rule 2).

| Mark | What it shows | The caption must say | Use when | Never |
|---|---|---|---|---|
| s.d. bar | Spread of the values | "mean ± s.d., n = 8 independent cultures" | The reader should see variability | Treat as a test |
| s.e.m. bar | Precision of a mean, s.d./√n | "mean ± s.e.m., n = …" | The venue's convention demands it; otherwise prefer a 95% CI | Choose it because the bars look shorter (*Nat. Biomed. Eng.* 2017) |
| 95% CI bar | Range consistent with the data for the estimate | Method: "t distribution, 4 degrees of freedom", "percentile bootstrap, 10,000 resamples", "stratified bootstrap over tasks" | Estimates and comparisons | Infer significance from overlap (Wilke; Krzywinski & Altman 2013) |
| Box plot | Median, quartiles, whiskers | "centre line, median; box, 25th–75th percentiles; whiskers, 1.5 × IQR; points beyond, individual values" | n above about 20 per group | n below 10; show the points instead |
| Violin | Kernel density | "Gaussian kernel, Scott bandwidth; inner lines, quartiles; n per group" | Large n where shape matters | Small n |
| Band around a fitted curve | Uncertainty of the fit | "95% confidence band from the parameter covariance" (or prediction band, named as such) | Fits | An unnamed grey band |
| Band around a mean curve | Spread across runs | "mean ± s.d. over 5 seeds; seeds vary initialization and data order" | ML training curves, repeated simulations | A band without the number of runs |
| Range bar | Minimum to maximum | "range over n runs" | Very few runs, alongside the points | Hide n |
| ± on a fitted parameter | Its standard error or CI | "Eₐ = 0.299 ± 0.002 eV (± s.e. from the least-squares covariance)" | Every fitted number shown in a figure | A bare ± |
| Measurement error bar | Instrument or propagated uncertainty | "1σ instrument uncertainty, propagated" | Physical measurements | Mixing with statistical error unannounced |
| Significance marks | Result of a named test | Test, sidedness, multiple-comparison correction, exact P, and the threshold behind each star | Only when the claim is a test | Stars without a test named in the caption |

Rules that sit behind the table:

- n counts independent units. Three wells from one plate are one sample, and three evaluations of
  one trained model are one run. For machine learning, n is independent training runs, and the
  caption names what varied between them (seed, initialization, data order, split), as the NeurIPS
  checklist asks.
- Show error bars and tests only for independently repeated experiments. A representative experiment
  states how many times it was repeated (Nature).
- Give exact n per group, never a range (Nature).
- Smoothing is declared with its method and window, and the unsmoothed data stay visible.

---

## Part 5 — Typography and layout defaults

What `science.mplstyle` sets, before `figkit.setup` applies the venue sizes from Part 1. The style
alone is tuned for an 89 mm single-column figure.

| Element | Setting | Why |
|---|---|---|
| Typeface | Arial, Helvetica, Liberation Sans, then DejaVu Sans (a fallback `check` rejects) | Nature, Cell, IEEE; Liberation Sans is metric-compatible with Arial |
| Mathematical text | mathtext with the same sans face (`mathtext.fontset: custom`) | One typeface; variables italic as in the text |
| Sizes | 7 pt labels, 6 pt ticks and legend; venues override | Inside Nature's 5–7 pt and Cell's 6–8 pt |
| Spines | Left and bottom, 0.6 pt, black | Open axes; inside 0.25–1 pt (Nature) and ≥ 0.5 pt (APS, ICML) |
| Ticks | Outward, 3 pt long, 0.6 pt wide, minor ticks off on linear axes | Nature requires tick marks; APS gets inward ticks on four sides |
| Data lines | 1.0 pt, round caps | Above every venue minimum |
| Markers | 3 pt, filled, 0.5 pt edge | APS warns that small open symbols fill in |
| Error bars | 0.75 pt in the demo, caps 1.5 pt | Caps help with few bars; drop them when bars are many (Wilke) |
| Colour cycle | Okabe-Ito, Part 3 | Colour-vision deficiency |
| Grid | Off | Nature lists background gridlines under "avoid" |
| Legend | No frame, tick size, short handles | Chartjunk |
| Axis multiplier | `axes.formatter.useoffset: False` | The ×10ⁿ corner text is a reading trap; put scale in the unit |
| Minus sign | Unicode minus | A hyphen is not a minus |
| Layout | Constrained layout, small pads | Aligned axes without clipped labels; fixed physical size |
| Images | `viridis`, nearest-neighbour interpolation | No invented smoothness between pixels |
| Export | `pdf.fonttype 42`, `ps.fonttype 42`, `svg.fonttype none`, 600 dpi PNG, `bbox` standard | Embedded TrueType; `bbox="tight"` would change the physical width |

---

## Part 6 — Captions

A caption is the explanation you would give standing next to the figure, written in advance for
the questions a reader would ask (Rougier et al. 2014, rule 4). It is prose that tells the reader
what to look at and how to read it. It is not a list of what the labels already say.

**Structure, in this order.**

1. **Title sentence: the claim.** One sentence stating the finding the figure supports, set in bold
   where the venue uses a bold title (Nature, *Science*, Cell). For a methods or schematic figure,
   a descriptive title is right. Never "This figure shows", "Results", or "Comparison of A and B".
2. **Each panel, in order.** What is plotted against what, which marks are measurements and which
   are model or simulation, and anything about the axes a reader could misread (a logarithmic axis,
   a normalisation, a shared or unshared scale).
3. **Encodings the figure does not define itself.** Prefer keys and direct labels inside the figure
   to colour names in the caption (Nature). The caption defines what remains: band, shading, dashed
   lines, arrows, symbols.
4. **Statistics.** Part 4: the statistic behind every mark, exact n and what it counts, the test and
   exact P values.
5. **What to see.** One sentence that points the reader to the feature that carries the claim ("the
   residuals show no trend with temperature"). For Nature, whose guidance asks legends to describe
   what is depicted rather than the results, keep the claim in the title sentence and drop this one.
6. **Provenance.** Where the data come from (instrument, dataset and version, simulation with seed),
   and the AI-use disclosure where the venue puts it in the caption (APS, Elsevier).

**Rules.**

- Every caption can be understood without the main text (APS, Nature, Caltech's caption guide).
- Symbols, abbreviations, units and notation match the text exactly.
- Every number in a caption comes from the same data file as the figure. Have the figure script
  write those numbers into a macros file (`figures/<name>_numbers.tex`) that the paper `\input`s, so
  text, caption and figure never disagree.
- Length: *Science* at most 200 words with a short bold title first; Nature under 250 words; Cell
  captions sit with the text, not in the image file; ICML and NeurIPS captions go below the figure.
- Prose rules from `writing.md` apply: claim first, no "This figure shows", no "clearly",
  "interestingly" or "significantly" without a test, no colon-separated label lists.

**Bad.**

> Figure 2: Relaxation time vs. inverse temperature. (a) Relaxation time. (b) Residuals. Blue:
> measured. Black: fit. Error bars: CI.

**Good** (the reference figure, `samples/figure_demo.pdf`).

> **Figure 2. Relaxation is thermally activated over a single barrier between 200 and 320 K.**
> (a) Relaxation time τ against inverse temperature on a logarithmic τ axis, where Arrhenius
> behaviour, τ = τ₀ exp(Eₐ/k_BT), is a straight line. Points are geometric means of n = 5
> independent measurements at each of 13 temperatures, and error bars are 95% confidence intervals
> (t distribution, 4 degrees of freedom, computed on ln τ). The line is a least-squares fit of ln τ
> against 1/T to all 65 measurements, Eₐ = 0.299 ± 0.002 eV (± standard error), and its 95%
> confidence band (grey) is narrower than the line except at the ends. (b) Relative residual of each
> measurement from the fit. The residuals scatter about zero with no trend across the range, which
> one barrier explains. Data are simulated (`figure_demo_data.csv`, seed 20261204).

---

## Part 7 — Tooling

`figkit.py` needs matplotlib ≥ 3.10 and numpy, and loads `science.mplstyle` from its own directory.

```python
import figkit

fig, (fit_ax, residual_ax) = figkit.new_figure(
    "nature", "single", 70, nrows=2, sharex=True, gridspec_kw={"height_ratios": (2.3, 1.0)},
)
...
figkit.label_panels(fig, [fit_ax, residual_ax], "nature")
for issue in figkit.check(fig, "nature", "single"):
    print(issue)
figkit.save(fig, "figures/fig2_relaxation", "nature", "single")
```

| Function | Does |
|---|---|
| `setup(venue)` | Loads the style and applies the venue's sizes (and boxed axes for `aps`) |
| `span_width_mm(venue, span)` / `figsize_inches(venue, span, height_mm)` | A span name from Part 1, or a width in mm, to physical size |
| `new_figure(venue, span, height_mm, **subplots)` | `setup` plus `plt.subplots` at the exact print size |
| `label_panels(fig, axes, venue)` | Venue panel labels, aligned by grid row and column, placed clear of the y label |
| `check(fig, venue, span=None)` | Returns the issues below; `span=None` assumes the nearest venue span |
| `save(fig, stem, venue, span=None)` | Runs `check` and raises `FigureCheckError` on any issue, then writes `stem.pdf` and a 600 dpi `stem.png` without timestamps, and rejects a PDF that contains Type 3 fonts |

What `check` detects, and the move that fixes each.

| Rule | Detects | Move |
|---|---|---|
| `size` | Figure width is not the print width (so fonts and lines scale), or printed height exceeds the venue maximum | Rebuild with `new_figure` at the span |
| `font-size` | Text below the venue minimum at print size, or above 7 pt in a Nature figure (panel labels exempt) | Use the sizes `setup` sets; never pass a smaller `fontsize` |
| `typeface` | Text resolved to a face other than Arial, Helvetica or Liberation Sans | `apt install fonts-liberation`, then delete `~/.cache/matplotlib` |
| `font-embedding` | `pdf.fonttype` is not 42 | Load the style |
| `overlap` | Two text boxes intersect (tick labels, labels, legend, annotations, panel labels) | Fewer ticks, shorter labels, horizontal bars, move the legend |
| `clipped` | Text runs past the figure edge | Shorten it; keep constrained layout on |
| `title` | An axes title or a figure suptitle | Delete it; the caption carries it |
| `legend` | A single-entry legend, or an entry or title that repeats an axis label | Delete it, or name what distinguishes the series |
| `colormap` | A rainbow-family colour map on any mapped artist | Part 3 |
| `axis-label` | A numeric axis with tick labels and no label | "Quantity (unit)" |
| `unit` | A numeric axis label with no unit in parentheses or brackets and no dimensionless word | Add the unit, or name the dimensionless quantity |
| `offset` | A ×10ⁿ or offset multiplier in the axis corner | Rescale the data and put the factor in the unit |
| `line-weight` | A visible spine, tick, line or line collection under 0.5 pt at print | Thicken it |
| `style` | Default matplotlib `tab10` colours | `figkit.setup`, the Okabe-Ito cycle |
| `3d` | A 3D axes | Colour, contours or small multiples |
| `code-name` | A label holding a name from the code, such as `MgO_edge100` or `fig_b1t` | Write what it is in the words of the paper |
| `unnamed-ticks` | An axis whose ticks no tick label or axis label names, in any panel that shares it | Name every row and column, or remove the ticks |

`check` cannot judge the message, the chart choice, whether axis ranges are honest, whether raw
data are shown, whether uncertainty is declared, whether colours mean the same thing across figures,
or the caption. Those belong to the reviewer in Part 8.

**Testing `check` itself.** `python3 samples/check_selftest.py` builds a figure with matplotlib's
defaults (6.4 × 4.8 in, a title, a one-entry legend named like its y axis, `jet`, unlabelled axes, a
10⁶ multiplier, 0.3 pt lines, overlapping category labels) and asserts that `check` reports all
twelve rules it breaks, then rebuilds the reference figure at every venue and span in Part 1 and
asserts that `check` reports nothing. Run it after any change to `figkit.py` or the style. A change
that makes it fail is wrong until shown otherwise.

---

## Part 8 — The QA pass

A reviewing agent that did not make the figure runs these checks, in order, over every figure before
it enters the paper. It reads the figure script, the data file, the PNG, the compiled PDF page and
the caption. Each check passes or fails. One failure sends the figure back.

1. **Reproduce.** Run the figure script from a clean checkout. The PDF and PNG hashes match the
   committed files, so the figure provably comes from the data file it names.
2. **Mechanical.** `figkit.check` returns no issues for the target venue and span.
3. **Five seconds at print size.** View the PNG scaled to its physical width (`width_mm / 25.4 × 150`
   pixels on screen) and the figure on the compiled PDF page at 100%. Without the caption, state the
   claim. If you cannot, or state a different one than the caption's title sentence, fail it.
4. **Chart choice.** The encoding is the one Part 2 gives for the question, and the compared items
   share an aligned scale.
5. **Raw data.** Individual values are visible where n is small (rule 7). No bar of means.
6. **Honest scales.** Bars start at zero. A truncated or broken axis is marked and stated. Small
   multiples share ranges or the caption says otherwise. The aspect ratio does not inflate a slope.
7. **Uncertainty.** Every mark is declared as Part 4 requires, and n matches the rows in the data
   file.
8. **Colour.** Convert the PNG to greyscale and to a deuteranopia simulation and check that every
   series and every colour-bar range is still distinguishable. Each condition has the same colour as
   in the paper's other figures.

   ```
   python3 -c "import matplotlib.pyplot as plt; im = plt.imread('fig.png')[..., :3]; plt.imsave('fig_grey.png', im @ [0.2126, 0.7152, 0.0722], cmap='gray', vmin=0, vmax=1)"
   python3 -c "import matplotlib.pyplot as plt, numpy as np; from colorspacious import cspace_convert; im = plt.imread('fig.png')[..., :3]; plt.imsave('fig_deut.png', np.clip(cspace_convert(im, {'name': 'sRGB1+CVD', 'cvd_type': 'deuteranomaly', 'severity': 100}, 'sRGB1'), 0, 1))"
   ```
9. **Text.** Sentence case, units in parentheses, symbols and abbreviations as in the text, true
   minus signs, no coloured text, nothing on top of busy image regions.
10. **Labels and legends.** Direct labels where they fit. No legend over data, none with one entry,
    none that repeats an axis.
11. **Panels.** Reading order, aligned axes, the venue's panel-label convention, consistent with the
    paper's other figures.
12. **Caption.** Part 6 structure, within the venue's word limit, and every number in it equals the
    value in the data, the figure and the text.
13. **Integrity.** No generated imagery anywhere. Image adjustments are global and documented, and
    any AI-use disclosure is where the venue puts it.
14. **In the paper.** Included at natural size with no scale factor, `pdffonts` on the compiled paper
    shows no Type 3 font from the figure, and the figure sits near its first reference.

The verdict is one line per figure: `PASS fig2` or `FIX fig2: [check] what is wrong, where, and the
move from this file that fixes it`.

---

## Wiring

```
craft/figures.md              ← this file, the source of truth
craft/science.mplstyle        → the defaults in Part 5
craft/figkit.py               → sizes (Part 1), panel labels, check (Part 7), save
craft/samples/figure_demo.py  → the reference figure and the caption in Part 6
craft/samples/check_selftest.py → proves check catches slop and passes the reference figure
craft/writing.md              → prose rules the captions also follow
```

When a review keeps catching the same problem, that is a missing rule in `check` or in Part 8, not
a missing reviewer. When a venue changes its specification, change Part 1 and `VENUES` in
`figkit.py` in the same edit.

---

## Sources

**Venue specifications and policies**

- [Nature research figure guide — Building and exporting figure panels](https://research-figure-guide.nature.com/figures/building-and-exporting-figure-panels/) — 89/183 mm, 170 mm maximum height, 5–7 pt, TrueType 2 or 42, formats accepted and refused
- [Nature research figure guide — Preparing figures: our specifications](https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications/) — 8 pt bold lowercase panel labels, units in parentheses, tick marks, the "avoid" list, `pdf.fonttype` 42 for matplotlib, accessible palette
- [Nature research figure guide — Image integrity](https://research-figure-guide.nature.com/figures/image-integrity/) — "The use of any sort of generative AI in figures is not permitted"
- [Nature — Final submission](https://www.nature.com/nature/for-authors/final-submission) — 120–136 mm column and a half, 0.25–1 pt line weights
- [Nature — Initial submission](https://www.nature.com/nature/for-authors/initial-submission) — legends under 250 words, exact n, error bars defined, avoid rainbow and red-green
- [Nature — Guide to preparing final artwork](https://www.nature.com/documents/nature-final-artwork.pdf)
- [Nature Research journals — Guide to preparing final artwork](https://www.nature.com/documents/NRJs-guide-to-preparing-final-artwork.pdf)
- [Nature editorial — Why Nature will not allow the use of generative AI in images and video (2023)](https://www.nature.com/articles/d41586-023-01546-4)
- [Springer Nature — Artificial Intelligence editorial policy (risk-based, 2026)](https://www.nature.com/nature-portfolio/editorial-policies/ai) — photorealistic generated images in the red tier
- [*Science* — Instructions for preparing an initial manuscript](https://www.science.org/content/page/instructions-preparing-initial-manuscript) — uppercase panel labels, 200-word captions with a bold title
- [*Science* — Instructions for preparing a revised manuscript](https://www.science.org/content/page/instructions-preparing-revised-manuscript) — 5.7/12.1/18.4 cm, about 7 pt and never below 5 pt
- [*Science* — Figure preparation guide (2022)](https://www.science.org/do/10.5555/page.2385607/full/author_figure_prep_guide_2022.pdf) — 10 pt bold panel labels, 0.28 pt minimum line
- [*Science* journals — Editorial policies](https://www.science.org/content/page/science-journals-editorial-policies) — AI-generated images need explicit editor permission
- [Cell Press — Figure guidelines](https://www.cell.com/information-for-authors/figure-guidelines) and [Digital image guidelines](https://www.cell.com/figureguidelines) — 85/114/174 mm, Arial, 6–8 pt, 0.5–1.5 pt lines, 300/500/1000 dpi
- [APS — PRL Information for Contributors](https://journals.aps.org/prl/info/infoL.html) — 8.6 cm column, 2 mm lettering, 0.5 pt lines, 600 dpi, text in the caption
- [APS — Style basics](https://journals.aps.org/authors/style-basics) and [Physical Review Style and Notation Guide](https://cdn.journals.aps.org/files/styleguide-pr.pdf) — (a), (b) part labels
- [APS — AI-based writing tools policy](https://journals.aps.org/authors/ai-based-writing-tools) — AI used for figures disclosed in the caption
- [IEEE Author Center — Resolution and size](https://journals.ieeeauthorcenter.ieee.org/create-your-ieee-journal-article/create-graphics-for-your-article/resolution-and-size/) and [File formatting](https://journals.ieeeauthorcenter.ieee.org/create-your-ieee-journal-article/create-graphics-for-your-article/file-formatting/) — 3.5/7.16 in, 9–10 pt, embedded fonts
- [IEEE Author Center — Submission policies](https://conferences.ieeeauthorcenter.ieee.org/author-ethics/guidelines-and-policies/submission-policies/) — AI-generated figures disclosed in the acknowledgments
- [Formatting Instructions for NeurIPS 2026](https://www.overleaf.com/latex/templates/formatting-instructions-for-neurips-2026/bjdwqfdkyftc) — 5.5 in text block, legible in colour or black and white
- [NeurIPS Paper Checklist](https://neurips.cc/public/guides/PaperChecklist) — error bars defined, factors of variability stated
- [ICML 2026 example paper](https://media.icml.cc/Conferences/ICML2026/Styles/example_paper.pdf) — lines at least 0.5 pt, no title inside the figure, every axis named
- [kourgeorge/arxiv-style](https://github.com/kourgeorge/arxiv-style) — 6.5 in text width, Times body, Helvetica sans
- [Elsevier — Generative AI policies for journals](https://www.elsevier.com/about/policies-and-standards/generative-ai-policies-for-journals) — AI only for explanatory images, disclosed in each caption; never to fabricate or alter data or images derived from it

**Design and perception**

- [Rougier, Droettboom & Bourne — Ten Simple Rules for Better Figures (2014)](https://doi.org/10.1371/journal.pcbi.1003833)
- [Wilke — Fundamentals of Data Visualization: Directory of visualizations](https://clauswilke.com/dataviz/directory-of-visualizations.html), [Visualizing uncertainty](https://clauswilke.com/dataviz/visualizing-uncertainty.html), [Common pitfalls of color use](https://clauswilke.com/dataviz/color-pitfalls.html), [Multi-panel figures](https://clauswilke.com/dataviz/multi-panel-figures.html), [Titles, captions and tables](https://clauswilke.com/dataviz/figure-titles-captions.html), [Your axis labels are too small](https://clauswilke.com/dataviz/small-axis-labels.html), [Don't go 3D](https://clauswilke.com/dataviz/no-3d.html)
- [Tufte — The Visual Display of Quantitative Information, 2nd ed. (2001)](https://www.edwardtufte.com/book/the-visual-display-of-quantitative-information/) — data-ink, chartjunk, small multiples
- [Cleveland & McGill — Graphical Perception (JASA 1984)](https://doi.org/10.1080/01621459.1984.10478080) — the ranking of elementary perceptual tasks
- [Datawrapper — Why not to use two axes, and what to use instead](https://www.datawrapper.de/blog/dualaxis)
- [Caltech Hixon Writing Center — Composing effective figure captions (2024)](https://writing.caltech.edu/documents/27629/HWC-FigureCaptionHandout.1-2024.pdf)

**Colour**

- [Wong — Points of view: Color blindness (Nature Methods 2011)](https://www.nature.com/articles/nmeth.1618)
- [Okabe & Ito — Color Universal Design](https://jfly.uni-koeln.de/color/)
- [Paul Tol — Colour schemes](https://sronpersonalpages.nl/~pault/)
- [Crameri, Shephard & Heron — The misuse of colour in science communication (Nature Communications 2020)](https://www.nature.com/articles/s41467-020-19160-7)
- [Crameri — Scientific colour maps 9.0 (2026)](https://www.fabiocrameri.ch/colourmaps/), [Zenodo](https://doi.org/10.5281/zenodo.1243862)
- [Nuñez, Anderton & Renslow — cividis (PLOS ONE 2018)](https://doi.org/10.1371/journal.pone.0199239)
- [Borland & Taylor — Rainbow Color Map (Still) Considered Harmful (2007)](https://doi.org/10.1109/MCG.2007.323435)

**Uncertainty and showing data**

- [Cumming, Fidler & Vaux — Error bars in experimental biology (J Cell Biol 2007)](https://doi.org/10.1083/jcb.200611141)
- [Krzywinski & Altman — Error bars (Nature Methods 2013)](https://www.nature.com/articles/nmeth.2659)
- [Nature Methods editorial — Kick the bar chart habit (2014)](https://www.nature.com/articles/nmeth.2837)
- [Weissgerber et al. — Beyond Bar and Line Graphs (PLOS Biology 2015)](https://doi.org/10.1371/journal.pbio.1002128)
- [Drummond & Vowler — Show the data, don't conceal them (2011)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3087125/)
- [Nature Biomedical Engineering — Show the dots in plots (2017)](https://www.nature.com/articles/s41551-017-0079)
- [Agarwal et al. — Deep RL at the Edge of the Statistical Precipice (NeurIPS 2021)](https://arxiv.org/abs/2108.13264)

**What generated figures get wrong**

- [chart-plot: Closing the Last Mile of Academic Chart Generation (2026)](https://arxiv.org/html/2606.09174) — default 6.4 × 4.8 in figures at column width, ticks at 4.2 pt
- [PlotCraft benchmark (2025)](https://arxiv.org/abs/2511.00010) — 23 LLMs, chaotic layouts and obscured labels on multi-panel figures
- [Are LLMs ready for visualization? (2024)](https://arxiv.org/html/2403.06158v1) — default-styled output, legends over data, clipped labels
- [Better Graphs (2026)](https://temataro.github.io/better-graphs/) — "most matplotlib output looks like matplotlib"
- [Vice — Study with AI-generated figures retracted, Frontiers (2024)](https://www.vice.com/en/article/ai-midjourney-rat-penis-study-retracted-frontiers/)
- [AI detectors are poor western blot classifiers (PeerJ 2025)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11847483/) — why provenance, not detection, is the defence
