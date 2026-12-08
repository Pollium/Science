#!/usr/bin/env python3
import argparse
import bisect
import re
import statistics
import sys
from dataclasses import dataclass, field
from pathlib import Path

COLONS_PER_1000_MAX = 3.0
SEMICOLONS_PER_1000_MAX = 3.0
DASHES_PER_1000_MAX = 1.0
WATCH_WORDS_PER_1000_MAX = 3.0
RHETORICAL_TRIADS_PER_1000_MAX = 1.0
SIGNIFICANCE_TAILS_PER_1000_MAX = 1.0
LABEL_COLONS_MAX = 0
LISTS_IN_PROSE_MAX = 0
INLINE_HEADERS_IN_PROSE_MAX = 0
BANNED_PHRASES_MAX = 0
NEGATIVE_PARALLELISMS_MAX = 0
STACKED_HEDGES_MAX = 0
SUMMARY_CLOSERS_MAX = 1
PARAGRAPH_OPENER_VIOLATIONS_MAX = 0
CONNECTIVE_OPENER_SHARE_MAX = 0.15
ADDITIVE_OPENER_SHARE_MAX = 0.03
SENTENCE_MEAN_MIN = 15.0
SENTENCE_MEAN_MAX = 32.0
SENTENCE_CV_MIN = 0.35
SENTENCE_CV_MAX = 0.55
MIN_SENTENCES_FOR_RHYTHM_GATES = 15
MIN_SENTENCES_PER_RHYTHM_PARAGRAPH = 4
UNIFORM_PARAGRAPH_CV_MAX = 0.20
STACCATO_PARAGRAPH_MEAN_MAX = 12.0
OVERLOADED_PARAGRAPH_MEAN_MIN = 40.0
FLAGGED_PARAGRAPH_SHARE_MAX = 0.25
NOMINALIZATIONS_PER_1000_WARN = 75.0
FIRST_PERSON_MIN_WORDS = 1000
HEDGES_FOR_STACK = 3
RHETORICAL_TRIAD_STOCK_ITEMS = 2
MIN_ALLOWED_COUNT = 1
MIN_WORDS_IN_PARAGRAPH = 4
SNIPPET_RADIUS = 30
DEFAULT_MAX_FINDINGS = 200
WORDS_PER_RATE = 1000

EXIT_CLEAN = 0
EXIT_GATE_FAILED = 1
EXIT_USAGE = 2

SENTINEL = "\x01"
PROTECTED_DOT = "\x02"
MATH_PLACEHOLDER = "X"
SUPPORTED_SUFFIXES = (".tex", ".md", ".markdown")
VENDORED = re.compile(r"(?:^|/)(?:build|estilo[^/]*|styles?|packages|assets|refs?|templates?)(?:/|$)", re.IGNORECASE)

BANNED_PHRASES = (
    (r"\bdelv(?:e|es|ed|ing)\b|\bdeep[- ]dive\b", "say what you did: 'we measured', 'we compare'"),
    (r"\btapestr(?:y|ies)\b|\binterwoven\b|\bintricate interplay\b", "name the parts and how they connect"),
    (r"\btestament to\b|\bstands? as an?\b|\bserves? as an? (?:cornerstone|testament|reminder|catalyst|beacon)\b", "use 'is', then give the evidence"),
    (r"\bshowcas(?:e|es|ed|ing)\b|\bunderscor(?:e|es|ed|ing)\b|\bhighlight(?:s|ed|ing)? the (?:importance|significance|need|potential|value)\b", "report the result and say what follows from it"),
    (r"\bpivotal\b|\bparamount\b|\bcornerstone\b|\blinchpin\b", "say what depends on it, and how strongly"),
    (r"\bintricate\b|\bintricacies\b|\bmultifaceted\b", "name the specific structure or the facets you treat"),
    (r"\bmeticulous(?:ly)?\b", "describe the procedure; care shows in detail, not adjectives"),
    (r"\brealm\b|\blandscape of\b|\bin the (?:era|age) of\b|\bin today['’]s\b", "name the field and its state, or start from the problem"),
    (r"\bgroundbreaking\b|\bgame[- ]chang(?:er|ing)\b|\brevolutioni[sz](?:e|es|ed|ing)\b|\bparadigm shift\b", "state the size of the advance against a named baseline"),
    (r"\bseamless(?:ly)?\b", "give the measured overhead or the step no longer needed"),
    (r"\bever[- ](?:evolving|growing|changing|increasing)\b", "give the rate of change, or cut"),
    (r"\bnavigat(?:e|es|ed|ing) (?:the )?(?:complex|challeng|landscape)\w*|\bembark(?:s|ed|ing)?\b|\bjourney\b", "say what was solved or decided"),
    (r"\bharness(?:es|ed|ing)?\b|\bunlock(?:s|ed|ing)?\b|\bempower(?:s|ed|ing)?\b|\bfoster(?:s|ed|ing)?\b|\bbolster(?:s|ed|ing)?\b|\bgarner(?:s|ed|ing)?\b", "use the plain verb (use, enable, increase, support) with its measured effect"),
    (r"\bholistic(?:ally)?\b|\bmyriad\b|\bplethora\b|\bvibrant\b|\bcutting[- ]edge\b", "give the number or name what is included"),
    (r"\bplay(?:s|ed|ing)? an? (?:crucial|pivotal|vital|key|critical|central|important|significant|essential) role\b", "state what it does: 'sets', 'limits', 'accounts for 40% of'"),
    (r"\bit is (?:important|worth|crucial|essential|interesting) (?:to note|noting|to mention|to highlight|to emphasi[sz]e)\b|\bit should be noted\b|\bworth noting\b", "delete the frame and state the point"),
    (r"\bshed(?:s|ding)? (?:new )?light on\b|\bpav(?:e|es|ed|ing) the way\b|\bopen(?:s|ed|ing)? (?:up )?(?:new )?avenues\b|\bset(?:s|ting)? the stage\b", "say what was learned, or name the next experiment it enables"),
    (r"\bvaluable insights?\b|\b(?:provides?|offers?|gains?|yields?) (?:new |deeper |novel |key |important |crucial )?insights?\b|\ba (?:deeper|better|more nuanced|nuanced) understanding\b", "state the insight itself"),
    (r"\b(?:has|have) (?:garnered|attracted|gained|received|drawn) (?:significant|considerable|increasing|growing|much|widespread|substantial) (?:attention|interest)\b", "open with the problem or the fact, not the attention it gets"),
    (r"\bholds? (?:great |significant |immense |considerable )?promise\b|\bremains? (?:a |an )?(?:significant |major |key |open |formidable |critical )?challenge\b", "say what would follow and when, or what exactly cannot yet be done and why"),
    (r"\bin (?:conclusion|summary)\b|\bto summari[sz]e\b|\bto sum up\b", "end on the resolution itself, without announcing it"),
    (r"\b(?:rest|remainder) of (?:this|the) (?:paper|article|manuscript) is (?:organi[sz]ed|structured)\b|\bis organi[sz]ed as follows\b|\bin this (?:section|paper|work|article|study),? we (?:will )?(?:discuss|present|describe|explore|introduce|examine)\b", "cut the roadmap; let headings and topic sentences orient the reader"),
    (r"\bas (?:mentioned|discussed|noted|stated|described) (?:above|earlier|previously|before)\b", "repeat the needed fact in a few words, or cut"),
)

WATCH_WORDS = (
    r"\bcrucial(?:ly)?\b", r"\bnotably\b", r"\badditionally\b", r"\bfurthermore\b", r"\bmoreover\b",
    r"\bcomprehensive(?:ly)?\b", r"\benhanc(?:e|es|ed|ing|ement|ements)\b", r"\bleverag(?:e|es|ed|ing)\b",
    r"\butili[sz](?:e|es|ed|ing|ation)\b", r"\bfacilitat(?:e|es|ed|ing)\b", r"\binsights?\b", r"\bvaluable\b",
    r"\bhighlight(?:s|ed|ing)?\b", r"\balign(?:s|ed)? with\b", r"\binterplay\b", r"\blandscape\b", r"\bnovel\b",
    r"\bnuanced\b", r"\bremarkabl[ey]\b", r"\bintriguing(?:ly)?\b", r"\bimportantly\b",
    r"\bunderpin(?:s|ned|ning)?\b", r"\bserves? as\b", r"\bplays? an? role\b", r"\ba wide (?:range|variety|array) of\b",
    r"\bvarious\b", r"\brather than\b",
)

ADDITIVE_WITHOUT_COMMA = ("moreover", "furthermore", "additionally", "in addition")
ADDITIVE_WITH_COMMA = ("also", "notably", "importantly", "interestingly", "crucially", "remarkably", "indeed",
                       "further", "besides", "what is more", "on top of that")
CONNECTIVE_WITHOUT_COMMA = ("however", "thus", "therefore", "hence", "consequently", "nevertheless",
                            "nonetheless", "accordingly", "as a result", "in contrast", "conversely",
                            "on the other hand", "in summary", "in conclusion", "to this end",
                            "to address this", "taken together", "for example", "for instance",
                            "in particular", "despite this", "building on this")
CONNECTIVE_WITH_COMMA = ("similarly", "likewise", "meanwhile", "subsequently", "first", "firstly", "second",
                         "secondly", "third", "thirdly", "finally", "lastly", "overall", "specifically",
                         "collectively", "ultimately", "in short")

STOCK_TRIAD_ITEMS = frozenset((
    "robust", "robustness", "scalable", "scalability", "efficient", "efficiency", "accurate", "accuracy",
    "interpretable", "interpretability", "reliable", "reliability", "flexible", "flexibility", "generalizable",
    "generalisable", "generalizability", "transparent", "transparency", "reproducible", "reproducibility",
    "effective", "effectiveness", "comprehensive", "novel", "simple", "simplicity", "fast", "speed",
    "lightweight", "versatile", "versatility", "practical", "principled", "elegant", "powerful", "intuitive",
    "holistic", "sustainable", "sustainability", "inclusive", "equitable", "innovative", "innovation",
    "seamless", "actionable", "trustworthy", "safe", "safety", "fair", "fairness", "adaptable", "adaptability",
    "modular", "modularity", "extensible", "extensibility", "usable", "usability", "rigorous", "rigor", "rigour",
    "clarity", "consistent", "consistency", "stable", "stability", "insightful", "impactful", "engaging",
))

HEADING_LEVELS = {"part": 0, "chapter": 0, "section": 1, "subsection": 2, "subsubsection": 3,
                  "paragraph": 4, "subparagraph": 5}
RUN_IN_LEVEL = 4

DROPPED_ENVIRONMENTS = ("figure", "table", "tabular", "tabularx", "tabulary", "longtable", "wrapfigure",
                        "subfigure", "algorithm", "algorithmic", "algorithm2e", "lstlisting", "verbatim",
                        "Verbatim", "minted", "tikzpicture", "thebibliography", "comment", "filecontents")
MATH_ENVIRONMENTS = ("equation", "align", "alignat", "gather", "multline", "flalign", "eqnarray",
                     "displaymath", "math", "subequations", "dmath")

DROP_COMMANDS = frozenset((
    "cite", "citep", "citet", "citealp", "citealt", "citeauthor", "citeyear", "citenum", "parencite",
    "textcite", "autocite", "footcite", "nocite", "ref", "eqref", "autoref", "cref", "Cref", "pageref",
    "vref", "label", "url", "footnote", "footnotetext", "thanks", "includegraphics", "bibliography",
    "bibliographystyle", "printbibliography", "addbibresource", "input", "include", "vspace", "hspace",
    "vskip", "hskip", "newcommand", "renewcommand", "providecommand", "def", "usepackage", "documentclass",
    "title", "author", "date", "affiliation", "affil", "address", "email", "keywords", "maketitle",
    "tableofcontents", "setlength", "addtolength", "setcounter", "pagestyle", "thispagestyle", "caption",
    "captionof", "begin", "end", "appendix", "linenumbers",
))
TEXT_SYMBOLS = {"ldots": "...", "dots": "...", "textendash": "–", "textemdash": "—", "LaTeX": "LaTeX",
                "TeX": "TeX", "textless": "<", "textgreater": ">", "textasciitilde": "~"}
LINK_COMMANDS = frozenset(("href",))
ESCAPED_LITERALS = "%&_#$"
ACCENT_MARKS = "'`^\"~=."
SPACING_MARKS = ",;:! "

ABBREVIATIONS = ("e.g.", "i.e.", "et al.", "Fig.", "Figs.", "fig.", "figs.", "Eq.", "Eqs.", "eq.", "eqs.",
                 "Ref.", "Refs.", "ref.", "Sec.", "Secs.", "Tab.", "vs.", "cf.", "approx.", "resp.", "Dr.",
                 "Prof.", "No.", "Nos.", "Vol.", "Ch.", "Suppl.", "ca.", "viz.", "Inc.", "Ltd.", "St.")

REFERENCE_TITLES = re.compile(r"^(?:references|bibliography|works cited|literature cited|reference list)$", re.I)
LIST_TOLERANT_TITLES = re.compile(
    r"method|material|setup|protocol|implementation|appendix|supplement|availability|acknowledg|"
    r"author contribution|hyperparameter|reproducibility|checklist|notation|funding|competing interest|ethics",
    re.I)

WORD = re.compile(r"[A-Za-z0-9]+(?:['’\-][A-Za-z0-9]+)*")
COLON = re.compile(r"(?<!\d):(?!\d)")
SEMICOLON = re.compile(r";")
DASH = re.compile(r"—|(?<=\s)[–-](?=\s)")
CITATION_PARENTHESIS = re.compile(r"\([^()]*\b(?:1[89]|20)\d\d[a-z]?\b[^()]*\)")
SENTENCE_BOUNDARY = re.compile(r"(?<=[.!?])[\"”’)\]]*\s+(?=[\"“(\[]?[A-Z0-9])")
LABEL_COLON = re.compile(r"^[\"“(]?[A-Z][\w-]*(?:\s+[\w-]+){0,2}\s*:\s")
NEGATIVE_PARALLELISM = re.compile(
    r"\bnot (?:just|only|merely|simply)\b|\b(?:is|are|was|were)n['’]t (?:just|only|merely|simply)\b|"
    r"\bit['’]s not\b[^.]{1,80}?\bit['’]s\b|\bis not (?:a|an|the) [^.,;]{1,40}?, (?:it|but) is\b", re.I)
TRIAD = re.compile(r"\b([A-Za-z][A-Za-z-]+),\s+([A-Za-z][A-Za-z-]+),?\s+(?:and|or)\s+([A-Za-z][A-Za-z-]+)\b")
ANY_TRIAD = re.compile(r"\b[\w-]+(?:\s[\w-]+){0,2},\s[\w-]+(?:\s[\w-]+){0,2},?\s(?:and|or)\s[\w-]+")
SIGNIFICANCE_TAIL = re.compile(
    r",\s+(?:thereby\s+|thus\s+)?(highlighting|underscoring|emphasi[sz]ing|showcasing|reflecting|ensuring|"
    r"paving|fostering|marking|cementing|solidifying|reinforcing|illustrating|signal{1,2}ing|contributing to|"
    r"offering|providing|enabling|making it|setting the stage|opening the door|demonstrating)\b", re.I)
HEDGE_WORD = re.compile(
    r"\b(?:may|might|could|possibly|potentially|perhaps|probably|presumably|arguably|apparently|"
    r"seem(?:s|ed)?|appear(?:s|ed)?|suggest(?:s|ed)?|somewhat|relatively|likely|plausibly|conceivably|"
    r"tend(?:s|ed)? to)\b", re.I)
HEDGE_PAIR = re.compile(
    r"\b(?:may|might|could)\s+(?:potentially|possibly|perhaps|conceivably|plausibly)\b|"
    r"\b(?:potentially|possibly|perhaps)\s+(?:may|might|could)\b|\b(?:may|might|could)\s+(?:suggest|indicate|imply)\b|"
    r"\b(?:seems?|appears?)\s+to\s+(?:suggest|indicate|imply)\b|\bsuggests?\s+(?:a\s+)?(?:possible|potential)\b", re.I)
SUMMARY_CLOSER = re.compile(
    r"^[\"“(]?(?:overall|in summary|in conclusion|to summari[sz]e|to sum up|in short|taken together|collectively|"
    r"all in all|in essence|ultimately)\b", re.I)
NOMINALIZATION = re.compile(r"\b[a-z]{3,}(?:tion|sion|ment|ness|ity)s?\b", re.I)
FIRST_PERSON = re.compile(r"\b(?:[Ww]e|[Oo]urs?|us)\b")
BUT_WORD = re.compile(r"\bbut\b", re.I)
AND_WORD = re.compile(r"\band\b", re.I)

HEADING_COMMAND = re.compile(r"\\(" + "|".join(HEADING_LEVELS) + r")\*?\s*(?:\[[^\]]*\])?\s*\{")
ABSTRACT_BEGIN = re.compile(r"\\begin\{abstract\}")
APPENDIX_COMMAND = re.compile(r"\\appendix\b")
LIST_TOKEN = re.compile(r"\\(begin|end)\{(?:itemize|enumerate|description)\}")
LATEX_BOLD_LEAD = re.compile(r"^\s*(?:\\noindent\s*)?(?:\\textbf\s*\{|\{\\bf\b|\\bfseries\b)")
COMMAND_NAME = re.compile(r"[A-Za-z@]+")
DROPPED_ENVIRONMENT_PATTERN = re.compile(
    r"\\begin\{(" + "|".join(DROPPED_ENVIRONMENTS) + r")(\*?)\}.*?\\end\{\1\2\}", re.S)
MATH_ENVIRONMENT_PATTERN = re.compile(
    r"\\begin\{(" + "|".join(MATH_ENVIRONMENTS) + r")(\*?)\}.*?\\end\{\1\2\}", re.S)
DISPLAY_DOLLAR = re.compile(r"(?<!\\)\$\$.*?(?<!\\)\$\$", re.S)
BRACKET_MATH = re.compile(r"(?<!\\)\\\[.*?(?<!\\)\\\]", re.S)
PAREN_MATH = re.compile(r"(?<!\\)\\\(.*?(?<!\\)\\\)", re.S)
INLINE_DOLLAR = re.compile(r"(?<![\\$])\$(?!\$)(?:\\.|[^$\\])*\$", re.S)
LATEX_COMMENT = re.compile(r"(?<!\\)%")

MARKDOWN_FRONT_MATTER = re.compile(r"\A---\n.*?\n---[ \t]*\n", re.S)
HTML_COMMENT = re.compile(r"<!--.*?-->", re.S)
FENCED_CODE = re.compile(r"^[ \t]*(```|~~~)[^\n]*\n.*?^[ \t]*\1[^\n]*$", re.S | re.M)
INLINE_CODE = re.compile(r"`[^`\n]+`")
ATX_HEADING = re.compile(r"^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$")
MARKDOWN_LIST_ITEM = re.compile(r"^(\s*)(?:[-*+]|\d+[.)])\s+")
MARKDOWN_BOLD_LEAD = re.compile(r"^\s*(?:(?:[-*+]|\d+[.)])\s+)?(?:\*\*|__)\S")
MARKDOWN_RULE = re.compile(r"^\s*([-*_])(?:\s*\1){2,}\s*$")
MARKDOWN_IMAGE = re.compile(r"!\[[^\]]*\]\([^)]*\)")
MARKDOWN_LINK = re.compile(r"\[([^\]]+)\]\([^)]*\)")
MARKDOWN_BOLD = re.compile(r"(\*\*|__)(.+?)\1")
MARKDOWN_ITALIC = re.compile(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?!\w)|(?<![\w_])_(?!\s)(.+?)(?<!\s)_(?!\w)")
HTML_TAG = re.compile(r"</?[A-Za-z][^>]*>")
BARE_URL = re.compile(r"https?://\S+")
BLOCKQUOTE = re.compile(r"^\s*>\s?")
EMPTY_BRACKETS = re.compile(r"[ \t]*(?:\(\s*[,;]?\s*\)|\[\s*\])")
SPACE_BEFORE_PUNCTUATION = re.compile(r"[ \t]+([.,;:!?)])")
REPEATED_SPACE = re.compile(r"[ \t]+")

BANNED_PATTERNS = tuple((re.compile(pattern, re.I), move) for pattern, move in BANNED_PHRASES)
WATCH_PATTERN = re.compile("|".join(WATCH_WORDS), re.I)


def connective_pattern(without_comma, with_comma):
    plain = "|".join(re.escape(phrase) for phrase in without_comma)
    comma = "|".join(re.escape(phrase) for phrase in with_comma)
    return re.compile(r"^[\"“(]?(?:(?:" + plain + r")\b[ ,]|(?:" + comma + r"),)", re.I)


ADDITIVE_OPENER = connective_pattern(ADDITIVE_WITHOUT_COMMA, ADDITIVE_WITH_COMMA)
ANY_CONNECTIVE_OPENER = connective_pattern(ADDITIVE_WITHOUT_COMMA + CONNECTIVE_WITHOUT_COMMA,
                                           ADDITIVE_WITH_COMMA + CONNECTIVE_WITH_COMMA)


@dataclass
class Heading:
    line: int
    level: int
    title: str


@dataclass
class Source:
    lines: list
    headings: list
    list_lines: set
    list_starts: set
    bold_lead_lines: set
    appendix_line: int


@dataclass
class Paragraph:
    start_line: int
    section: str
    prose_section: bool
    is_list: bool
    bold_lead: bool
    text: str = ""
    line_starts: list = field(default_factory=list)
    line_numbers: list = field(default_factory=list)

    def add_line(self, number, raw):
        cleaned = clean_line(raw)
        if not cleaned:
            return
        if self.text:
            self.text += " "
        self.line_starts.append(len(self.text))
        self.line_numbers.append(number)
        self.text += cleaned

    def line_at(self, offset):
        index = bisect.bisect_right(self.line_starts, offset) - 1
        return self.line_numbers[max(index, 0)]


@dataclass
class Event:
    line: int
    section: str
    prose_section: bool


@dataclass
class Finding:
    line: int
    gate: str
    message: str


@dataclass
class Gate:
    key: str
    label: str
    value: str
    limit: str
    status: str


@dataclass
class Report:
    path: Path
    words: int
    sentences: int
    paragraphs: int
    lists: int
    gates: list
    findings: list
    information: str


def preserve_lines(original, replacement=""):
    missing = original.count("\n") - replacement.count("\n")
    return replacement + ("\n" + SENTINEL) * max(missing, 0)


def replace_preserving_lines(pattern, text, replacement):
    return pattern.sub(lambda match: preserve_lines(match.group(0), replacement), text)


def clean_line(raw):
    line = raw.replace(SENTINEL, " ")
    line = EMPTY_BRACKETS.sub("", line)
    line = SPACE_BEFORE_PUNCTUATION.sub(r"\1", line)
    return REPEATED_SPACE.sub(" ", line).strip()


def normalize_dashes_and_quotes(text):
    text = text.replace("---", "—")
    text = re.sub(r"(?<=\d)--(?=\d)", "–", text)
    text = text.replace("--", "–")
    return text.replace("``", "\"").replace("''", "\"")


def matching_close(text, start):
    opening = text[start]
    closing = "}" if opening == "{" else "]"
    depth = 0
    index = start
    while index < len(text):
        char = text[index]
        if char == "\\":
            index += 2
            continue
        if char == opening:
            depth += 1
        elif char == closing:
            depth -= 1
            if depth == 0:
                return index
        index += 1
    return None


def read_arguments(text, position):
    arguments = []
    while position < len(text) and text[position] in "[{":
        closing = matching_close(text, position)
        if closing is None:
            break
        if text[position] == "{":
            arguments.append(text[position + 1:closing])
        position = closing + 1
    return position, arguments


def consume_symbol(text, index, output):
    following = text[index + 1] if index + 1 < len(text) else ""
    if following in ESCAPED_LITERALS and following:
        output.append(following)
        return index + 2
    if following in ACCENT_MARKS and following:
        position = index + 2
        if position < len(text) and text[position] == "{":
            closing = matching_close(text, position)
            if closing is not None:
                output.append(text[position + 1:closing])
                return closing + 1
        if position < len(text):
            output.append(text[position])
            return position + 1
        return position
    if following == "\\" or (following in SPACING_MARKS and following):
        output.append(" ")
        return index + 2
    if following == "\n":
        output.append("\n")
        return index + 2
    return index + 2


def strip_commands(text):
    output = []
    index = 0
    while index < len(text):
        char = text[index]
        if char == "\\":
            index = consume_command(text, index, output)
        elif char in "{}":
            index += 1
        else:
            output.append(char)
            index += 1
    return "".join(output)


def consume_command(text, index, output):
    name_match = COMMAND_NAME.match(text, index + 1)
    if not name_match:
        return consume_symbol(text, index, output)
    name = name_match.group(0)
    position = name_match.end()
    if position < len(text) and text[position] == "*":
        position += 1
    if name in TEXT_SYMBOLS:
        if text.startswith("{}", position):
            position += 2
        output.append(TEXT_SYMBOLS[name])
        return position
    position, arguments = read_arguments(text, position)
    if name in DROP_COMMANDS:
        kept = ""
    elif name in LINK_COMMANDS:
        kept = strip_commands(arguments[-1]) if arguments else ""
    else:
        kept = " ".join(strip_commands(argument) for argument in arguments)
    output.append(preserve_lines(text[index:position], kept))
    return position


def line_of(text, offset):
    return text.count("\n", 0, offset) + 1


def blank_outside_document(text):
    begin = text.find("\\begin{document}")
    if begin != -1:
        head_end = begin + len("\\begin{document}")
        text = "\n" * text.count("\n", 0, head_end) + text[head_end:]
    end = text.find("\\end{document}")
    if end != -1:
        text = text[:end] + "\n" * text.count("\n", end)
    return text


def strip_latex_comments(text):
    lines = []
    for line in text.split("\n"):
        match = LATEX_COMMENT.search(line)
        if match:
            kept = line[:match.start()]
            line = kept if kept.strip() or not line.strip() else SENTINEL
        lines.append(line)
    return "\n".join(lines)


def extract_latex_headings(text):
    headings = [Heading(line_of(text, match.start()), 1, "Abstract") for match in ABSTRACT_BEGIN.finditer(text)]
    pieces = []
    cursor = 0
    for match in HEADING_COMMAND.finditer(text):
        if match.start() < cursor:
            continue
        closing = matching_close(text, match.end() - 1)
        if closing is None:
            continue
        title = clean_line(strip_commands(text[match.end():closing])).rstrip(".")
        headings.append(Heading(line_of(text, match.start()), HEADING_LEVELS[match.group(1)], title))
        pieces.append(text[cursor:match.start()])
        pieces.append(preserve_lines(text[match.start():closing + 1]))
        cursor = closing + 1
    pieces.append(text[cursor:])
    headings.sort(key=lambda heading: heading.line)
    return headings, "".join(pieces)


def find_latex_lists(text):
    list_lines = set()
    list_starts = set()
    depth = 0
    for number, line in enumerate(text.split("\n"), start=1):
        if depth > 0:
            list_lines.add(number)
        for token in LIST_TOKEN.finditer(line):
            if token.group(1) == "begin":
                if depth == 0:
                    list_starts.add(number)
                depth += 1
            else:
                depth = max(depth - 1, 0)
            list_lines.add(number)
    return list_lines, list_starts


def read_latex(text):
    text = blank_outside_document(text)
    text = strip_latex_comments(text)
    text = replace_preserving_lines(DROPPED_ENVIRONMENT_PATTERN, text, "")
    text = replace_preserving_lines(MATH_ENVIRONMENT_PATTERN, text, f" {MATH_PLACEHOLDER} ")
    for pattern in (DISPLAY_DOLLAR, BRACKET_MATH):
        text = replace_preserving_lines(pattern, text, f" {MATH_PLACEHOLDER} ")
    for pattern in (PAREN_MATH, INLINE_DOLLAR):
        text = replace_preserving_lines(pattern, text, MATH_PLACEHOLDER)
    headings, text = extract_latex_headings(text)
    list_lines, list_starts = find_latex_lists(text)
    raw_lines = text.split("\n")
    bold_lead_lines = {number for number, line in enumerate(raw_lines, start=1) if LATEX_BOLD_LEAD.match(line)}
    appendix = APPENDIX_COMMAND.search(text)
    appendix_line = line_of(text, appendix.start()) if appendix else 0
    text = normalize_dashes_and_quotes(strip_commands(text)).replace("~", " ")
    return Source(text.split("\n"), headings, list_lines, list_starts, bold_lead_lines, appendix_line)


def strip_markdown_inline(line):
    line = MARKDOWN_IMAGE.sub("", line)
    line = MARKDOWN_LINK.sub(r"\1", line)
    line = MARKDOWN_BOLD.sub(r"\2", line)
    line = MARKDOWN_ITALIC.sub(lambda match: match.group(1) or match.group(2), line)
    line = HTML_TAG.sub("", line)
    return BARE_URL.sub("", line)


def markdown_title_heading(headings):
    if not headings:
        return None
    top_level = min(heading.level for heading in headings)
    top = [heading for heading in headings if heading.level == top_level]
    has_deeper = any(heading.level > top_level for heading in headings)
    if len(top) == 1 and has_deeper and headings[0] is top[0]:
        return top[0]
    return None


def read_markdown(text):
    text = MARKDOWN_FRONT_MATTER.sub(lambda match: "\n" * match.group(0).count("\n"), text)
    text = replace_preserving_lines(HTML_COMMENT, text, "")
    text = replace_preserving_lines(FENCED_CODE, text, "")
    text = replace_preserving_lines(DISPLAY_DOLLAR, text, f" {MATH_PLACEHOLDER} ")
    text = replace_preserving_lines(INLINE_DOLLAR, text, MATH_PLACEHOLDER)
    text = INLINE_CODE.sub(MATH_PLACEHOLDER, text)
    headings = []
    list_lines = set()
    list_starts = set()
    bold_lead_lines = set()
    lines = []
    previous_was_list = False
    for number, line in enumerate(text.split("\n"), start=1):
        heading = ATX_HEADING.match(line)
        if heading:
            headings.append(Heading(number, len(heading.group(1)), clean_line(strip_markdown_inline(heading.group(2)))))
            lines.append("")
            previous_was_list = False
            continue
        if line.lstrip().startswith("|") or MARKDOWN_RULE.match(line):
            lines.append("")
            previous_was_list = False
            continue
        if MARKDOWN_BOLD_LEAD.match(line):
            bold_lead_lines.add(number)
        is_item = bool(MARKDOWN_LIST_ITEM.match(line))
        continues_item = previous_was_list and line.strip() and line[:1].isspace()
        if is_item or continues_item:
            if not previous_was_list:
                list_starts.add(number)
            list_lines.add(number)
            line = MARKDOWN_LIST_ITEM.sub("", line)
            previous_was_list = True
        elif line.strip():
            previous_was_list = False
        line = BLOCKQUOTE.sub("", line)
        lines.append(normalize_dashes_and_quotes(strip_markdown_inline(line)))
    title = markdown_title_heading(headings)
    headings = [heading for heading in headings if heading is not title]
    return Source(lines, headings, list_lines, list_starts, bold_lead_lines, 0)


def section_state(stack, in_appendix):
    titles = [heading.title for heading in stack]
    section_titles = [heading.title for heading in stack if heading.level < RUN_IN_LEVEL]
    section = section_titles[-1] if section_titles else (titles[-1] if titles else "front matter")
    tolerant = in_appendix or any(LIST_TOLERANT_TITLES.search(title) for title in titles)
    return section, not tolerant


def build_paragraphs(source):
    headings_by_line = {}
    for heading in source.headings:
        headings_by_line.setdefault(heading.line, []).append(heading)
    paragraphs = []
    list_events = []
    run_in_events = []
    stack = []
    references_level = None
    current = None
    for number, raw in enumerate(source.lines, start=1):
        in_appendix = bool(source.appendix_line) and number >= source.appendix_line
        for heading in headings_by_line.get(number, []):
            if current:
                paragraphs.append(current)
                current = None
            while stack and stack[-1].level >= heading.level:
                stack.pop()
            stack.append(heading)
            if REFERENCE_TITLES.match(heading.title):
                references_level = heading.level
            elif references_level is not None and heading.level <= references_level:
                references_level = None
            if heading.level >= RUN_IN_LEVEL:
                section, prose = section_state(stack, in_appendix)
                run_in_events.append(Event(number, section, prose))
        if references_level is not None:
            continue
        section, prose = section_state(stack, in_appendix)
        if number in source.list_starts:
            list_events.append(Event(number, section, prose))
        if not raw.strip():
            if current:
                paragraphs.append(current)
            current = None
            continue
        is_list = number in source.list_lines
        if current and current.is_list != is_list:
            paragraphs.append(current)
            current = None
        if not clean_line(raw):
            continue
        if current is None:
            current = Paragraph(number, section, prose, is_list, number in source.bold_lead_lines)
        current.add_line(number, raw)
    if current:
        paragraphs.append(current)
    return [paragraph for paragraph in paragraphs if paragraph.text], list_events, run_in_events


def count_words(text):
    return len(WORD.findall(text))


def split_sentences(text):
    protected = text
    for abbreviation in ABBREVIATIONS:
        protected = protected.replace(abbreviation, abbreviation.replace(".", PROTECTED_DOT))
    sentences = []
    start = 0
    for boundary in SENTENCE_BOUNDARY.finditer(protected):
        sentences.append((start, text[start:boundary.start()]))
        start = boundary.end()
    sentences.append((start, text[start:]))
    return [(offset, sentence.strip()) for offset, sentence in sentences if count_words(sentence)]


def snippet(text, start, end):
    left = max(start - SNIPPET_RADIUS, 0)
    right = min(end + SNIPPET_RADIUS, len(text))
    prefix = "..." if left > 0 else ""
    suffix = "..." if right < len(text) else ""
    return prefix + text[left:right] + suffix


def is_rhetorical_triad(items):
    return sum(item.lower() in STOCK_TRIAD_ITEMS for item in items) >= RHETORICAL_TRIAD_STOCK_ITEMS


def allowed_count(limit_per_unit, units):
    return max(MIN_ALLOWED_COUNT, limit_per_unit * units)


def rate(count, words):
    return WORDS_PER_RATE * count / words if words else 0.0


def rate_gate(key, label, count, words, limit):
    status = "FAIL" if count > allowed_count(limit, words / WORDS_PER_RATE) else "ok"
    return Gate(key, label, f"{rate(count, words):.1f}", f"<= {limit:.1f}", status)


def count_gate(key, label, count, limit):
    return Gate(key, label, str(count), f"<= {limit}", "FAIL" if count > limit else "ok")


def share_gate(key, label, count, total, limit):
    share = count / total if total else 0.0
    status = "FAIL" if count > allowed_count(limit, total) else "ok"
    return Gate(key, label, f"{100 * share:.0f}%", f"<= {100 * limit:.0f}%", status)


def band_gate(key, label, value, low, high, enough):
    if not enough:
        return Gate(key, label, "-", f"{low:g}-{high:g}", "n/a")
    status = "ok" if low <= value <= high else "FAIL"
    return Gate(key, label, f"{value:.2f}" if high < 1 else f"{value:.1f}", f"{low:g}-{high:g}", status)


def paragraph_rhythm(lengths):
    mean = statistics.fmean(lengths)
    variation = statistics.pstdev(lengths) / mean if mean else 0.0
    if mean < STACCATO_PARAGRAPH_MEAN_MAX:
        return (f"staccato: {len(lengths)} sentences averaging {mean:.0f} words; join the steps of one thought "
                "with the words that relate them")
    if mean > OVERLOADED_PARAGRAPH_MEAN_MIN:
        return (f"overloaded: {len(lengths)} sentences averaging {mean:.0f} words; split where a sentence has "
                "more than one point to stress")
    if variation < UNIFORM_PARAGRAPH_CV_MAX:
        return (f"uniform rhythm: {len(lengths)} sentences of {min(lengths)}-{max(lengths)} words (CV "
                f"{variation:.2f}); merge or split by meaning, give the key claim a short sentence")
    return None


@dataclass
class Tally:
    findings: list = field(default_factory=list)
    counts: dict = field(default_factory=dict)

    def add(self, gate, line, message):
        self.findings.append(Finding(line, gate, message))
        self.counts[gate] = self.counts.get(gate, 0) + 1

    def count(self, gate):
        return self.counts.get(gate, 0)


def check_punctuation(paragraph, tally):
    text = paragraph.text
    for match in COLON.finditer(text):
        tally.add("colons", paragraph.line_at(match.start()),
                  f"colon in \"{snippet(text, match.start(), match.end())}\"; keep it only before a promised list, "
                  "equation or expansion")
    masked = CITATION_PARENTHESIS.sub(lambda match: " " * len(match.group(0)), text)
    for match in SEMICOLON.finditer(masked):
        tally.add("semicolons", paragraph.line_at(match.start()),
                  f"semicolon in \"{snippet(text, match.start(), match.end())}\"; two sentences or a subordinate "
                  "clause unless the pair must be read together")
    for match in DASH.finditer(text):
        tally.add("dashes", paragraph.line_at(match.start()),
                  f"dash in \"{snippet(text, match.start(), match.end())}\"; commas or parentheses for an aside, "
                  "a full stop or 'so' for a conclusion")


def check_sentence(sentence, line_at, tally):
    banned_spans = []
    for pattern, move in BANNED_PATTERNS:
        for match in pattern.finditer(sentence):
            banned_spans.append(match.span())
            tally.add("banned", line_at(match.start()), f"\"{match.group(0)}\": {move}")
    for match in WATCH_PATTERN.finditer(sentence):
        if any(start < match.end() and match.start() < end for start, end in banned_spans):
            continue
        tally.add("watch", line_at(match.start()), f"watch word \"{match.group(0)}\"")
    for match in NEGATIVE_PARALLELISM.finditer(sentence):
        tally.add("negative-parallelism", line_at(match.start()),
                  f"\"{snippet(sentence, match.start(), match.end())}\"; drop the denied half and state the claim")
    for match in TRIAD.finditer(sentence):
        if is_rhetorical_triad(match.groups()):
            tally.add("triads", line_at(match.start()),
                      f"\"{match.group(0)}\"; keep the one property you measured and give the number")
    tally.counts["any-triad"] = tally.count("any-triad") + len(ANY_TRIAD.findall(sentence))
    for match in SIGNIFICANCE_TAIL.finditer(sentence):
        tally.add("significance-tails", line_at(match.start()),
                  f"\"{snippet(sentence, match.start(), match.end())}\"; end on the fact and let the next sentence "
                  "say why it matters")
    if HEDGE_PAIR.search(sentence) or len(HEDGE_WORD.findall(sentence)) >= HEDGES_FOR_STACK:
        tally.add("stacked-hedges", line_at(0),
                  f"\"{snippet(sentence, 0, 50)}\"; one hedge, on the uncertain part")
    if LABEL_COLON.match(sentence):
        tally.add("label-colons", line_at(0),
                  f"\"{snippet(sentence, 0, 30)}\"; make the label the subject of a sentence or state the point")
    if ADDITIVE_OPENER.match(sentence):
        tally.add("additive-share", line_at(0), f"sentence opens with an additive connective: \"{snippet(sentence, 0, 20)}\"")
    if ANY_CONNECTIVE_OPENER.match(sentence):
        tally.add("connective-share", line_at(0), f"sentence opens with a connective: \"{snippet(sentence, 0, 20)}\"")


def check_paragraph_opening(paragraph, first_sentence, previous_opened_with_connective, tally):
    opener = first_sentence.split(",")[0].split()[:3]
    words = " ".join(opener)
    if ADDITIVE_OPENER.match(first_sentence):
        tally.add("paragraph-openers", paragraph.start_line,
                  f"paragraph opens with \"{words}\"; open with old information from the previous paragraph")
    elif previous_opened_with_connective and ANY_CONNECTIVE_OPENER.match(first_sentence):
        tally.add("paragraph-openers", paragraph.start_line,
                  f"second paragraph in a row opening with a connective (\"{words}\"); put the link in the content")
    return bool(ANY_CONNECTIVE_OPENER.match(first_sentence))


def analyze(path, source):
    paragraphs, list_events, run_in_events = build_paragraphs(source)
    tally = Tally()
    words = sum(count_words(paragraph.text) for paragraph in paragraphs)
    for paragraph in paragraphs:
        check_punctuation(paragraph, tally)
    for event in list_events:
        if event.prose_section:
            tally.add("lists", event.line, f"list in \"{event.section}\"; write the items as sentences joined by "
                                           "their logic, or move an inventory to Methods or a table")
    for event in run_in_events:
        if event.prose_section:
            tally.add("inline-headers", event.line, f"run-in heading in \"{event.section}\"; write a topic sentence")
    prose_paragraphs = [paragraph for paragraph in paragraphs
                        if not paragraph.is_list and count_words(paragraph.text) >= MIN_WORDS_IN_PARAGRAPH]
    lengths = []
    sentence_total = 0
    eligible_paragraphs = 0
    previous_section = None
    previous_opened_with_connective = False
    for paragraph in prose_paragraphs:
        if paragraph.bold_lead and paragraph.prose_section:
            tally.add("inline-headers", paragraph.start_line,
                      f"bold lead-in in \"{paragraph.section}\"; write a topic sentence that carries it")
        sentences = split_sentences(paragraph.text)
        if not sentences:
            continue
        sentence_lengths = [count_words(sentence) for _, sentence in sentences]
        lengths.extend(sentence_lengths)
        sentence_total += len(sentences)
        for offset, sentence in sentences:
            check_sentence(sentence, lambda position, base=offset: paragraph.line_at(base + position), tally)
        if paragraph.section != previous_section:
            previous_opened_with_connective = False
        previous_opened_with_connective = check_paragraph_opening(
            paragraph, sentences[0][1], previous_opened_with_connective, tally)
        previous_section = paragraph.section
        if len(sentences) >= 2 and SUMMARY_CLOSER.match(sentences[-1][1]):
            tally.add("summary-closers", paragraph.line_at(sentences[-1][0]),
                      f"\"{snippet(sentences[-1][1], 0, 40)}\"; end the paragraph on its point, not a restatement")
        if len(sentence_lengths) >= MIN_SENTENCES_PER_RHYTHM_PARAGRAPH:
            eligible_paragraphs += 1
            verdict = paragraph_rhythm(sentence_lengths)
            if verdict:
                tally.add("paragraph-rhythm", paragraph.start_line, verdict)
    prose_text = " ".join(paragraph.text for paragraph in prose_paragraphs)
    prose_words = count_words(prose_text)
    enough_sentences = len(lengths) >= MIN_SENTENCES_FOR_RHYTHM_GATES
    mean_length = statistics.fmean(lengths) if lengths else 0.0
    variation = statistics.pstdev(lengths) / mean_length if enough_sentences and mean_length else 0.0
    nominalizations = rate(len(NOMINALIZATION.findall(prose_text)), prose_words)
    first_person = len(FIRST_PERSON.findall(prose_text))
    gates = [
        rate_gate("colons", "colons per 1,000 words", tally.count("colons"), words, COLONS_PER_1000_MAX),
        count_gate("label-colons", "label colons", tally.count("label-colons"), LABEL_COLONS_MAX),
        rate_gate("semicolons", "semicolons per 1,000 words", tally.count("semicolons"), words, SEMICOLONS_PER_1000_MAX),
        rate_gate("dashes", "dashes per 1,000 words", tally.count("dashes"), words, DASHES_PER_1000_MAX),
        count_gate("lists", "lists in prose sections", tally.count("lists"), LISTS_IN_PROSE_MAX),
        count_gate("inline-headers", "bold or run-in headers in prose", tally.count("inline-headers"),
                   INLINE_HEADERS_IN_PROSE_MAX),
        count_gate("banned", "banned words and phrases", tally.count("banned"), BANNED_PHRASES_MAX),
        rate_gate("watch", "watch words per 1,000 words", tally.count("watch"), words, WATCH_WORDS_PER_1000_MAX),
        count_gate("negative-parallelism", "negative parallelisms", tally.count("negative-parallelism"),
                   NEGATIVE_PARALLELISMS_MAX),
        rate_gate("triads", "reflexive triads per 1,000 words", tally.count("triads"), words,
                  RHETORICAL_TRIADS_PER_1000_MAX),
        rate_gate("significance-tails", "significance tails per 1,000 words", tally.count("significance-tails"),
                  words, SIGNIFICANCE_TAILS_PER_1000_MAX),
        count_gate("stacked-hedges", "stacked hedges", tally.count("stacked-hedges"), STACKED_HEDGES_MAX),
        count_gate("summary-closers", "summary closers", tally.count("summary-closers"), SUMMARY_CLOSERS_MAX),
        count_gate("paragraph-openers", "additive openers and connective chains", tally.count("paragraph-openers"),
                   PARAGRAPH_OPENER_VIOLATIONS_MAX),
        share_gate("connective-share", "sentences opening with a connective", tally.count("connective-share"),
                   sentence_total, CONNECTIVE_OPENER_SHARE_MAX),
        share_gate("additive-share", "sentences opening with an additive", tally.count("additive-share"),
                   sentence_total, ADDITIVE_OPENER_SHARE_MAX),
        band_gate("sentence-mean", "mean sentence length (words)", mean_length, SENTENCE_MEAN_MIN,
                  SENTENCE_MEAN_MAX, enough_sentences),
        band_gate("sentence-cv", "sentence-length CV", variation, SENTENCE_CV_MIN, SENTENCE_CV_MAX, enough_sentences),
        share_gate("paragraph-rhythm", "paragraphs with flat or broken rhythm", tally.count("paragraph-rhythm"),
                   eligible_paragraphs, FLAGGED_PARAGRAPH_SHARE_MAX),
        Gate("nominalizations", "nominalizations per 1,000 words", f"{nominalizations:.0f}",
             f"warn > {NOMINALIZATIONS_PER_1000_WARN:.0f}",
             "warn" if nominalizations > NOMINALIZATIONS_PER_1000_WARN else "ok"),
        Gate("first-person", "first person (we, our)", str(first_person), "warn at 0",
             "warn" if prose_words >= FIRST_PERSON_MIN_WORDS and first_person == 0 else "ok"),
    ]
    ands = len(AND_WORD.findall(prose_text))
    narrative_index = 100 * len(BUT_WORD.findall(prose_text)) / ands if ands else 0.0
    information = (f"narrative index (but/and x100) {narrative_index:.0f}; triads of any kind "
                   f"{rate(tally.count('any-triad'), words):.1f} per 1,000 words")
    return Report(path, words, sentence_total, len(prose_paragraphs), len(list_events), gates, tally.findings,
                  information)


def read_source(path):
    text = path.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n").replace("\r", "\n")
    if path.suffix == ".tex":
        return read_latex(text)
    return read_markdown(text)


def print_report(report, max_findings, summary_only):
    failed = [gate for gate in report.gates if gate.status == "FAIL"]
    print(f"prose_lint  {report.path}")
    print(f"  {report.words} words of body text, {report.paragraphs} prose paragraphs, "
          f"{report.sentences} sentences, {report.lists} lists")
    print()
    print(f"  {'gate':<42}{'value':>8}  {'limit':<10}status")
    for gate in report.gates:
        print(f"  {gate.label:<42}{gate.value:>8}  {gate.limit:<10}{gate.status}")
    print(f"  info: {report.information}")
    flagged = {gate.key for gate in report.gates if gate.status in ("FAIL", "warn")}
    findings = sorted((finding for finding in report.findings if finding.gate in flagged),
                      key=lambda finding: finding.line)
    if findings and not summary_only:
        print()
        print("  findings")
        for finding in findings[:max_findings]:
            print(f"  {report.path}:{finding.line}  [{finding.gate}] {finding.message}")
        if len(findings) > max_findings:
            print(f"  ... {len(findings) - max_findings} more")
    print()
    verdict = f"FAIL ({len(failed)} of {len(report.gates)} gates)" if failed else "PASS"
    print(f"  result: {verdict}")
    print()
    return not failed


def collect_paths(arguments):
    paths = []
    for argument in arguments:
        path = Path(argument)
        if path.is_dir():
            paths.extend(sorted(candidate for candidate in path.rglob("*") if candidate.suffix in SUPPORTED_SUFFIXES and not VENDORED.search(candidate.relative_to(path).as_posix())))
        elif path.is_file() and path.suffix in SUPPORTED_SUFFIXES:
            paths.append(path)
        else:
            print(f"prose_lint: not a .tex or .md file or directory: {argument}", file=sys.stderr)
            return None
    return paths


def main():
    parser = argparse.ArgumentParser(description="Report the mechanical tells named in craft/writing.md.")
    parser.add_argument("paths", nargs="+", help=".tex or .md files, or directories to search")
    parser.add_argument("--summary", action="store_true", help="print the gates without the findings")
    parser.add_argument("--max-findings", type=int, default=DEFAULT_MAX_FINDINGS)
    arguments = parser.parse_args()
    paths = collect_paths(arguments.paths)
    if not paths:
        return EXIT_USAGE
    passed = [print_report(analyze(path, read_source(path)), arguments.max_findings, arguments.summary)
              for path in paths]
    return EXIT_CLEAN if all(passed) else EXIT_GATE_FAILED


if __name__ == "__main__":
    sys.exit(main())
