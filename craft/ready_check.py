"""Refuse a paper that still shows it is unfinished.

Run from the workspace root: python3 craft/ready_check.py [paper]
It exits 1 and names every problem when the LaTeX sources carry open flags for the authors, admit
results that were not checked or rerun, hold placeholders, keep an abstract longer than journals
take, show too few figures for their length, or build into pages where a table, figure or line
runs past the margin.
"""

import argparse
import re
import sys
from pathlib import Path

ABSTRACT_MAX_WORDS = 250
OVERFULL_TOLERANCE_PT = 5.0
FIGURES_MIN = 4
WORDS_PER_FIGURE = 2000
GRAPHIC = re.compile(r"\\includegraphics")
VENDORED = re.compile(r"(?:^|/)(?:build|estilo[^/]*|styles?|packages|assets|refs?|templates?)(?:/|$)", re.IGNORECASE)
FLAG = re.compile(r"^\s*%.*\b(?:FLAG|TODO|FIXME|XXX|EDITOR|AUTHORS? (?:TO|SHOULD|MUST)|PLEASE (?:SUPPLY|CONFIRM|ADD|STATE))\b", re.IGNORECASE)
UNFINISHED = [
    (r"\bnot (?:yet )?(?:been )?(?:validated|verified|rerun|re-run|recomputed|reproduced|checked)\b", "admits results that were not checked; rerun or remove them"),
    (r"\b(?:have|has) yet to (?:establish|verify|rerun|re-run|check|confirm|determine)\b", "admits work left undone; do it or cut the claim"),
    (r"\byet to be (?:established|verified|rerun|re-run|confirmed|determined)\b", "admits work left undone; do it or cut the claim"),
    (r"\bis not (?:yet )?established\b", "leaves a result unexplained; explain it, measure it, or cut it"),
    (r"\bwere obtained before (?:this|the) correction\b", "reports numbers from a build known to be wrong; recompute them"),
    (r"\bcarry (?:this|the|a known) error\b", "reports numbers with a known error; recompute them"),
    (r"\bplaceholder\b|\bTBD\b|\[(?:Zenodo|DOI|citation needed|ref)[^\]]*\]|\?\?", "leaves a placeholder in the text"),
]
LEFTOVER_PACKAGES = re.compile(r"\\usepackage(?:\[[^\]]*\])?\{[^}]*\b(?:lipsum|blindtext|todonotes)\b[^}]*\}")
ABSTRACT = re.compile(r"\\begin\{abstract\}(.*?)\\end\{abstract\}", re.DOTALL)
OVERFULL = re.compile(r"^Overfull \\hbox \(([\d.]+)pt too wide\) (?:in paragraph|in alignment|detected) at lines? (\d+)(?:--(\d+))?", re.MULTILINE)
COMMAND = re.compile(r"\\[a-zA-Z@]+\*?(?:\[[^\]]*\])?")


def sources(paper):
    return sorted(path for path in paper.rglob("*.tex") if not VENDORED.search(path.relative_to(paper).as_posix()))


def without_comments(text):
    return "\n".join(re.sub(r"(?<!\\)%.*$", "", line) for line in text.splitlines())


def words_of(latex):
    plain = COMMAND.sub(" ", re.sub(r"\$[^$]*\$|\\\([^)]*\\\)", " x ", latex))
    return len(re.findall(r"[A-Za-z0-9][A-Za-z0-9'.-]*", plain.replace("{", " ").replace("}", " ")))


def check_source(path, root, problems):
    text = path.read_text(encoding="utf-8", errors="replace")
    name = path.relative_to(root).as_posix()
    for number, line in enumerate(text.splitlines(), start=1):
        if FLAG.search(line):
            problems.append(f"{name}:{number}: open flag for the authors: {line.strip()[:160]}")
        if LEFTOVER_PACKAGES.search(line) and not line.lstrip().startswith("%"):
            problems.append(f"{name}:{number}: leftover package in the preamble: {line.strip()}")
    body = without_comments(text)
    for pattern, advice in UNFINISHED:
        for match in re.finditer(pattern, body, re.IGNORECASE):
            number = body.count("\n", 0, match.start()) + 1
            problems.append(f"{name}:{number}: \"{match.group(0)}\" {advice}")
    for match in ABSTRACT.finditer(body):
        count = words_of(match.group(1))
        if count > ABSTRACT_MAX_WORDS:
            number = body.count("\n", 0, match.start()) + 1
            problems.append(f"{name}:{number}: the abstract runs {count} words; keep it under {ABSTRACT_MAX_WORDS}, with the problem, the contribution and the main result")


def check_figures(paper, problems):
    texts = [without_comments(path.read_text(encoding="utf-8", errors="replace")) for path in sources(paper)]
    figures = sum(len(GRAPHIC.findall(text)) for text in texts)
    words = sum(words_of(text) for text in texts)
    wanted = max(FIGURES_MIN, round(words / WORDS_PER_FIGURE))
    if figures < wanted:
        problems.append(f"paper: {figures} figures for {words} words; a paper this long needs at least {wanted}, so show each main result, the system and the method as figures and keep tables for inventories")


def check_build(paper, problems):
    logs = sorted((paper / "build").glob("*.log")) if (paper / "build").is_dir() else []
    if not logs:
        problems.append("paper/build holds no LaTeX log; compile the paper before it is final")
        return
    for log in logs:
        text = log.read_text(encoding="utf-8", errors="replace")
        for match in OVERFULL.finditer(text):
            width = float(match.group(1))
            if width > OVERFULL_TOLERANCE_PT:
                lines = match.group(2) if match.group(3) is None else f"{match.group(2)}-{match.group(3)}"
                problems.append(f"{log.name}: something runs {width:.0f}pt past the margin at source lines {lines}; fit the table or figure to the text width")


def main():
    parser = argparse.ArgumentParser(description="Refuse a paper that still shows it is unfinished.")
    parser.add_argument("paper", nargs="?", default="paper")
    arguments = parser.parse_args()
    paper = Path(arguments.paper)
    if not paper.is_dir():
        print(f"ready_check: no folder {paper}", file=sys.stderr)
        return 2
    problems = []
    for path in sources(paper):
        check_source(path, paper.parent, problems)
    check_figures(paper, problems)
    check_build(paper, problems)
    for problem in problems:
        print(problem)
    print(f"ready_check: {'FAIL' if problems else 'PASS'}, {len(problems)} problems")

    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
