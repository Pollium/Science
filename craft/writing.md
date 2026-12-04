# Prose standard

The rules every paper Pollium Science writes or edits follows: research papers, methods papers, and
the human papers the platform imports to review and improve. Writing agents apply Part 0 while they
draft. Editing agents run Part 3 over every draft. `prose_lint.py` enforces what can be counted.

The failure this file targets is not prose that is wrong. It is prose that is correct and fluent
and still cannot be followed as an argument: ideas cut apart by colons, semicolons and full stops,
enumerations where a chain of reasoning should be, and transition words standing in for logic they
only announce. That failure has a measured signature. At least 13.5% of 2024 PubMed abstracts went
through an LLM, which shows up as a sudden excess of style words such as *delves*, *underscores* and
*showcasing* (Kobak et al. 2025), and up to 22% of computer-science papers contain LLM-modified text
(Liang et al. 2025). Generated drafts carry about 2.5 times the colons of the human originals they
replace, nine times the bullet lists, and in rewrites of academic text they flatten the variation in
sentence length 79% of the time. Readers feel it even when they cannot name it: blinded reviewers
described suspected generated abstracts as "vaguer and more formulaic" (Gao et al. 2023), and
fully generated abstracts are rated lowest for clarity and trust, while human abstracts that an LLM
only edited are rated highest (CHI 2026). Editing helps. Replacing the writer does not.

The idea underneath every rule: a paper is an argument told as a story. Paragraphs are its steps,
and each one carries the reader from something they already know to something new. Sentences link
because each begins with information the reader already holds and ends with the information that
is new, and logical words appear only where they name a relation the reader could not otherwise see.
Lists, colons and semicolons are rare tools kept for content that truly has their shape.

**How to read this.** Part 0 is the contract. Internalise it and apply it to every paragraph. Part 1
is lookup tables: banned words and constructions with the move that replaces each, punctuation and
rhythm budgets, per-section guidance, and what changes for a methods paper. Part 2 shows rewrites of
realistic paragraphs. Part 3 is the revision pass an editing agent runs over a draft. Part 4 is the
linter, Part 5 is what the evidence says about getting models to follow any of this, and Part 6 is
the sources.

> Agents stop following rule files reliably past roughly 200 lines or 15 directives in the core.
> Part 0 is 16 rules and stays that way. New material goes into the tables, never into Part 0.

---

## Part 0 — The contract

### 1. Find the story before you write a sentence.

Before drafting, write four sentences in Schimel's OCAR form: the **opening** (the larger problem and
why it matters), the **challenge** (the specific question, or the capability no method has), the
**action** (what was done and the two or three results that matter), and the **resolution** (what is
now known or possible that was not). Then compress them into Olson's And–But–Therefore: "X is
established AND Y follows from it, BUT Z is unknown, THEREFORE we did W and found V." A paper has one
central contribution, and the title names it (Mensh & Kording, rule 1). If the four sentences will
not come, the problem is the analysis, not the prose, and no amount of sentence work will fix it.
Every paragraph written afterwards serves one of the four.

### 2. Make each paragraph one step of the argument.

A paragraph opens with context the reader already has, develops one point, and ends on the sentence
the reader should remember (context–content–conclusion at paragraph scale, Mensh & Kording rule 3).
Write the paragraph's point as one sentence before you write the paragraph. If stating it takes an
"and", you have two paragraphs. Order the paragraphs so that the conclusion of each raises the
question the next one answers; that ordering is what makes a reader keep going. A paper paragraph
usually runs four to eight sentences. A one-sentence paragraph is a heading in disguise, and a
twelve-sentence paragraph is two steps fused together.

### 3. Put old information first and new information last.

Readers expect a sentence to begin with what they already know (the topic position) and to end with
what is new and worth emphasis (the stress position) (Gopen & Swan 1990). Open each sentence with a
word or idea carried over from the previous one, and let the new material arrive at the end, where
it becomes the starting point of the next sentence. Keep each subject close to its verb, and put the
action in the verb. This chaining, not transition words, is what makes prose read as one story.

```text
Bad:  Vacancy migration has a computed barrier of 0.44 eV. Diffusion was measured between 600
      and 1100 K. An activation energy of 0.42 eV came out of the Arrhenius fit.
Good: Between 600 and 1100 K, diffusion follows a single Arrhenius line with an activation energy
      of 0.42 eV. That value lies within error of the 0.44 eV barrier for vacancy migration, so
      vacancies carry the transport across the whole range.
```

### 4. Connect with the real logical relation, and only where the reader needs it.

When the relation between two sentences is not evident from their content, name it with the word
that states it exactly: *because*, *so*, *but*, *although*, *therefore*, *which means*, *unless*,
*for example*. When the relation is evident, leave it implicit, since too many connectives
patronise the reader and too few leave them guessing (Pinker 2014). Never open a paragraph with an
additive connective (*Moreover*, *Furthermore*, *Additionally*, *In addition*, *Notably*,
*Importantly*), and never open two consecutive paragraphs with any connective at all. If the only
relation you can state is "here is another thing", the paragraphs are in the wrong order or one of
them does not belong. Replacing a banned connective with its synonym changes nothing. When models
rewrite academic text, *furthermore* triples and *additionally* doubles (TextPulse 2026).

### 5. Give every section, and most paragraphs, an And–But–Therefore turn.

Narrative drive comes from tension between what is established, what contradicts it or is missing,
and what follows. Build the introduction toward the gap, each results paragraph toward the answer
to its question, and the discussion toward what that answer changes. A string of facts joined by
"and" (Olson's AAA) is a report rather than an argument, and a pile of *despite*, *however* and *yet*
(DHY) is confusion. The turn is in the logic, not in the word *but*. Abstracts written in a more
narrative style are cited more often (Hillier et al. 2016, 732 climate-science abstracts).

### 6. Write connected prose, not lists.

Reasons, findings, contributions, limitations and implications are steps of an argument, so write
them as sentences joined by their logic. A list is right only when its items are truly parallel and
independent and the reader will scan or execute them: protocol steps, a parameter inventory, the
datasets with their sizes. Such lists belong in Methods, a table or an appendix, never in the
abstract, introduction, results or discussion. Never bold the first words of a paragraph or an item
to make a header; write a topic sentence instead. Pangram counts 3 bullet lists per 10,000 words in
human text against 28 in AI text, and 2 bold spans against 65.

### 7. Use colons, semicolons and dashes as rare tools with one job each.

A colon introduces what its sentence has promised (a list, an equation, or an expansion of the
clause before it), and that clause must be a complete sentence. A semicolon joins two complete
clauses that each carry new information and must be read as a pair, because it opens a second
stress position (Gopen & Swan). A dash has almost no job in a scientific paper: use commas or
parentheses for an aside and a full stop or *so* for a conclusion. Never use a colon as a label
("Key result: ...") or to stage a reveal ("The answer: ..."). The budgets per 1,000 words of body
text are at most 3 colons, 3 semicolons and 1 dash (Part 1.3). When you remove a dash, rebuild the
sentence, because swapping dashes for colons or semicolons only moves the tell (Zavus 2026).

### 8. Let sentence length follow the thought.

Join the steps of one line of reasoning into one sentence, using the subordinating words that state
how they relate (*because*, *which*, *so that*, *when*, *whereas*), and give a claim that must land
a short sentence of its own. Split a sentence when it holds more candidates for emphasis than it has
stress positions (Gopen & Swan). Do not chop one idea into a run of short declaratives, because full
stops between the steps of a single thought sever the logic the reader needs. Do not manufacture
variety either, since models told to vary sentence length overshoot the human range (TextPulse
2026). Aim for 18–28 words per sentence on average, a coefficient of variation between 0.35 and 0.55,
and no paragraph of evenly sized sentences.

### 9. Make the actors subjects and their actions verbs.

Write "we measured", "the enzyme cleaves" and "the model overestimates", not "measurement was
performed", "cleavage occurs" and "an overestimation is observed". Turn nominalisations (*-tion*,
*-ment*, *-ity*, *-ance*) back into verbs unless they name an established concept or point back to
the previous sentence (Williams & Bizup). Write *is* when something is something; *serves as*,
*stands as*, *represents* and *functions as* are copula avoidance. Use *we* for what the authors did
and decided. Instruction-tuned models use nominalisations at 1.5–2 times the human rate (Reinhart
et al. 2025), and rewriting halves the use of the first person (TextPulse 2026).

### 10. Be specific, or cut.

Every claim carries its number, condition, comparison or citation. "Significantly improved" becomes
the effect, its uncertainty and its baseline; "plays a crucial role" becomes what the thing does and
how much; "a wide range of" becomes the range. Do not attach verdicts of importance to facts
("..., highlighting the potential of ..."). If a fact matters, the next sentence says what follows
from it. Reserve *significant* for statistical significance and name the test. Inflated
significance is the first content sign in Wikipedia's catalogue, and lack of specificity is one of
the seven categories professional writers correct in LLM text (Chakrabarty et al. 2025).

### 11. Calibrate certainty once per claim.

State measured facts without hedges. For an inference, put one hedge on the part that is uncertain,
choose it to match the evidence (*suggests*, *is consistent with*, *probably*), and say what would
settle the question. Never stack hedges ("may potentially suggest"), and never use a booster
(*clearly*, *undoubtedly*, *proves*) that the design cannot support. A limitation is a specific
threat stated with its consequence for the conclusion, never the ritual "our study has several
limitations".

### 12. Say each thing once, where it belongs.

Do not preview ("In this section we ..."), recap ("As mentioned above", "Overall, these results
show") or announce ("It is important to note"). End each paragraph on its point instead of a
sentence that restates the paragraph. Open a section with the question it answers rather than a
description of what it contains (Pinker on metadiscourse). Only the central claim recurs: in the
title, the abstract, the end of the introduction, the results headings and the first paragraph of
the discussion (Mensh & Kording, rule 4).

### 13. Use the plain word, and the same word for the same thing.

Choose the most ordinary word that is exact: *use* rather than *leverage* or *utilise*, *show*
rather than *showcase*, *examine* rather than *delve into*. The words in Part 1.1 never appear. Once
you have named a concept, keep the name, because a synonym makes readers wonder whether you now mean
something different (Mensh & Kording). When a listed word is the technical term, as in robust
regression or an energy landscape, keep it and make the technical sense plain.

### 14. State the positive claim directly.

Write what a thing is and does. "Not just X but Y", "not only X but also Y", "it is not X, it is Y"
and "Y rather than X" invent a misconception in order to correct it, so delete X and state Y with
its evidence. Group items in threes only when there are three of them, and never reach for a
string of adjectives ("efficient, scalable and robust") when one measurement would support one of
them. Pangram counts triads at 5 per 10,000 words in human text against 19 in AI text, and "not
just X but Y" at 1 against 3.

### 15. Write for a capable reader from the next field over.

The author is the person least able to see what a newcomer does not know (Mensh & Kording rule 2,
Pinker's curse of knowledge). Define each term and symbol at first use, spell out the step an
expert would skip, give the example before the abstraction, and drop acronyms that are not standard
in the field. Write in classic style, as if pointing at something the reader can see once you have
shown it to them (Pinker).

### 16. Revise as the reader, pass the gate, and never change the science.

A draft is finished when the revision pass (Part 3) has been run and `prose_lint.py` exits 0. An edit
never changes a number, the strength of a claim, a citation or a result; when an improvement would
need one of those, flag it for the human validator instead of making it. When improving an imported
paper, keep the author's voice and edit only where a rule is broken, because LLM rewriting reduces
the variance of writing complexity by 21–50% across corpora (Sourati et al. 2026). Report what you
changed, what the linter said, and anything you were unsure about.

---

## Part 1 — Lookup tables

### 1.1 Words

**Banned.** The linter fails on any of these. Most come from the excess-vocabulary studies (Kobak
et al. 2025, Liang et al. 2025, Juzek & Ward 2025), from the words that models inject when they
rewrite academic text (TextPulse 2026), and from Wikipedia's catalogue of AI vocabulary.

| Word or phrase | Move instead |
|---|---|
| *delve*, *deep dive* | Say what you did: "we measured", "we compare". |
| *tapestry*, *interwoven*, *intricate interplay* | Name the parts and how they connect. |
| *testament to*, *stands as*, *serves as a cornerstone* | Use *is*, then give the evidence. |
| *showcase*, *underscore*, *highlight the importance of* | Report the result and say what follows from it. |
| *pivotal*, *paramount*, *cornerstone*, *linchpin* | Say what depends on it, and how strongly. |
| *intricate*, *intricacies*, *multifaceted* | Name the specific structure or the facets you treat. |
| *meticulous(ly)* | Describe the procedure; care shows in detail, not in adjectives. |
| *realm*, *landscape of*, *in the era of*, *in today's* | Name the field and its state, or start from the problem. |
| *groundbreaking*, *game-changing*, *revolutionise*, *paradigm shift* | State the size of the advance against a named baseline. |
| *seamless(ly)* | Give the measured overhead or the step no longer needed. |
| *ever-evolving*, *ever-growing* | Give the rate of change, or cut. |
| *navigate the complexities*, *embark*, *journey* | Say what was solved or decided. |
| *harness*, *unlock*, *empower*, *foster*, *bolster*, *garner* | Use the plain verb (*use*, *enable*, *increase*, *support*) with its measured effect. |
| *holistic*, *myriad*, *plethora*, *vibrant*, *cutting-edge* | Give the number or name what is included. |
| *plays a crucial/pivotal/key/vital role* | State what it does: "sets", "limits", "accounts for 40% of". |
| *it is important/worth noting*, *it should be noted* | Delete the frame and state the point. |
| *sheds light on*, *paves the way*, *opens new avenues*, *sets the stage* | Say what was learned, or name the next experiment it enables. |
| *provides valuable insights*, *a deeper understanding* | State the insight itself. |
| *has garnered/attracted increasing attention* | Open with the problem or the fact, not with the attention it gets. |
| *holds promise*, *remains a challenge* | Say what would follow and under which condition, or what exactly cannot yet be done and why. |
| *in conclusion*, *in summary*, *to summarise* | End on the resolution itself, without announcing it. |
| *the rest of this paper is organised as follows*, *in this section we discuss* | Cut the roadmap; let headings and topic sentences orient the reader. |
| *as mentioned above*, *as discussed earlier* | Repeat the needed fact in a few words, or cut. |

**Watch.** These are legitimate words that models overuse. The linter counts them and fails above 3
per 1,000 words; individual human rates sit between 0.02 and 0.3 per 1,000 words in academic text
(TextPulse 2026), so a draft above the budget is showing the excess-vocabulary signature.

*crucial, notably, additionally, furthermore, moreover, comprehensive, enhance, leverage, utilise,
facilitate, insights, valuable, highlight* (as a verb), *align with, interplay, landscape, novel,
nuanced, remarkable, intriguing, importantly, underpin, serves as, plays a role, a wide range of,
various, rather than.*

Note that the vocabulary drifts. Authors dropped *delve* within months of its being flagged while
*significant* and *additionally* kept rising (Geng & Trotta 2025), and Wikipedia's list changes with
each model generation. A word list catches yesterday's model, which is why most of this file is
about structure.

### 1.2 Constructions

| Construction | Example | Evidence | Move |
|---|---|---|---|
| Additive paragraph opener, connective chain | "Moreover, ..." then "Furthermore, ..." | *furthermore* ×3 in AI rewrites (TextPulse); stock transitions open nearly every paragraph | Order paragraphs so each answers the question the previous one raised; open with old information, not a connective. |
| Label colon, staged reveal | "Key finding: ...", "The result? ..." | Colons 9.6 vs 3.8 per 1,000 words in AI drafts vs human originals (Zavus) | Make the label the subject of a sentence: "The key finding is that ...", or just state the finding. |
| Inline bold header | "**Effect of temperature.** We ..." | Bold 2 vs 65 per 10,000 words (Pangram) | Write a topic sentence that carries the same information. |
| List of contributions, findings or reasons | `\begin{itemize}` after "Our contributions are:" | Bullet lists 3 vs 28 per 10,000 words (Pangram) | One paragraph that states the question, the approach and the answer, each sentence leading to the next. |
| Negative parallelism | "not just accurate but also fast", "rather than relying on X" | 3× in AI text (Pangram); "It's not X, it's Y" up to 6.3× (Antislop) | Delete the denied half and state the positive claim with its number. |
| Reflexive triad | "efficient, scalable, and robust" | Triads 4× (Pangram) | Keep the one property you measured and give the measurement. |
| Significance tail | "..., highlighting the potential of ..." | Present participial clauses at 2–5× the human rate (Reinhart et al. 2025) | End the sentence on the fact; if it matters, the next sentence says why. |
| Stacked hedge | "may potentially suggest", "could possibly" | Hedging disclaimers are among the most common signs as of October 2026 (Wikipedia); ChatGPT essays lean on *may* far more than on any other hedge | One hedge, on the uncertain part, plus what would settle it. |
| Summary closer | "Overall, these results demonstrate ..." | Section summaries and outline-like conclusions (Wikipedia) | End the paragraph on its own point; cut the restatement. |
| "Despite these challenges" ending | "Despite these limitations, our findings provide valuable insights." | Outline-like conclusions about challenges and prospects (Wikipedia) | State the specific limitation and its consequence for the conclusion. |
| Formulaic opening | "In recent years, X has attracted increasing attention." | Generated abstracts judged "vaguer and more formulaic" (Gao et al. 2023) | Open with a specific fact or problem the reader can check. |
| Copula avoidance | "serves as", "stands as", "represents a" | Use of *is* and *are* in arXiv abstracts keeps falling (Geng & Trotta 2025) | Write *is*. |
| Vague demonstrative | "This shows that ..." | Writer's Diet "waste words" (Sword) | Name the referent: "This drop in error shows ...". |
| Figure as subject | "Figure 3 shows that the error decreases." | Mensh & Kording rule 7 | Claim first, figure in parentheses: "The error halves (Fig. 3)." |
| Elegant variation | "the model ... the framework ... the architecture" for one thing | Mensh & Kording rule 4 | One name per concept, used every time. |
| False range | "from single cells to entire ecosystems" | Listed in summaries of Wikipedia's catalogue | State the range actually studied. |
| Hollow intensifier | "Remarkably,", "Interestingly,", "Notably," | Injected 3× in rewrites (TextPulse, *notably*) | Cut; let the number carry the surprise. |
| Staccato run | "We trained it. It converged. Loss fell. This is good." | Newer models write sentences of 8–20 words (Wikipedia GPT-6 note); human academic mean 24–27 | Join the steps of one thought with the words that relate them. |
| Uniform rhythm | five sentences of 22–26 words each | Human CV 0.45, AI rewrites 0.38, 79% flatter (TextPulse) | Merge or split by meaning; give the key claim its own short sentence. |
| Reflexive title subtitle | "X: A Comprehensive Study of Y" | Colons in 100% of ChatGPT-4 titles vs 30% of human ones (JMLA 2026) | State the finding or the capability in one phrase. |

### 1.3 Punctuation and rhythm budgets

Rates are per 1,000 words of body prose after stripping LaTeX commands, math, figures, tables and
the bibliography. Treat the human baselines as indicative: several come from industry studies
whose authors sell detection or rewriting tools.

| Measure | Human scientific text | LLM text | Budget (linter) |
|---|---|---|---|
| Colons | 1.98 in academic sources (TextPulse); 3.8 across 20 genres (Zavus) | 9.6 in drafts from scratch (Zavus) | ≤ 3.0, and no label colons |
| Semicolons | 3.87 in academic sources, citation separators included (TextPulse) | 4.47 in rewrites (TextPulse) | ≤ 3.0 in prose with citations stripped |
| Em dashes (and spaced en dashes) | 3.2 in published essays (Freeburg 2026); only 4.2% of medRxiv Discussion sections had even one before ChatGPT | 10.6 GPT-4.1, 9.1 Claude Opus 4.6 (Freeburg); 11.6% of Discussions after ChatGPT and 20.3% in 2025 (medRxiv study) | ≤ 1.0 |
| Bullet or numbered lists | 3 per 10,000 words (Pangram) | 28 per 10,000 words (Pangram) | 0 in prose sections |
| Bold lead-ins | 2 bold spans per 10,000 words (Pangram) | 65 per 10,000 words | 0 in prose sections |
| Watch words (Part 1.1) | 0.02–0.3 each (TextPulse) | several-fold higher | ≤ 3.0 combined |
| Sentence-initial connectives | 7.5% of sentences (TextPulse) | 5.6% in rewrites, but additive ones injected | ≤ 15% overall, ≤ 3% additive |
| Mean sentence length | 26.8 words in academic sources, 24.3 in CS and engineering (TextPulse) | 24.8 in rewrites; about 10–12 in recent chat output | 15–32 (target 18–28) |
| Sentence-length CV | 0.45 (TextPulse, 60,779 texts); 0.40 (TextPulse prompt study) | 0.38 in rewrites, 0.32 by default, 0.55–0.58 when told to vary | 0.35–0.55 |
| Nominalisations | 58 (TextPulse, suffix count) | 75 | warning above 75 |
| First person | 4.3 (TextPulse) | 2.2 | warning when absent from a long draft |
| Commas, parentheses | commas 62.7, parentheses 15.6 | commas 71.2, parentheses 14.0 | not gated; parentheses are the human habit for asides |

### 1.4 Sections

**Title.** It names the central contribution as a claim or a capability ("Ligament size alone sets
the strength of nanoporous gold"). Avoid the reflexive colon subtitle and the words *towards*,
*comprehensive* and *novel*.

**Abstract.** One paragraph unless the venue prescribes headings, 150–250 words, no citations and
no lists. It follows Mensh & Kording's rule 5 in five moves that read as one story: one or two
sentences of context narrowing to the gap, one sentence on why the gap matters, a "here we" sentence
naming the approach, two or three sentences of results with their numbers, and one sentence that
answers the gap and says what changes. The usual failure is the formulaic opening plus results
without numbers plus a closer about "potential"; replace all three with checkable facts.

**Introduction.** A funnel of three to five paragraphs, each of which orients, states what is known,
and ends on what is unknown at a narrower scale than the one before (Mensh & Kording rule 6). The
gap is stated as something specific that cannot yet be done or is not yet known, never as "remains a
challenge". The last paragraph states the question, the approach and the answer in connected prose,
and it replaces the contributions list. There is no broad literature review and no roadmap paragraph;
when a venue insists on a roadmap, it gets one sentence.

**Related work** (when the venue has the section). Organise it by idea, not by paper, and end each
paragraph on how this paper differs. A sequence of "A et al. did X. B et al. did Y." is a list
written as sentences.

**Methods.** Use lead–development structure (Schimel): each subsection opens with what the step
achieves and why, then gives the details someone needs to reproduce or judge it. Use the past
tense for what was done and the present for what the method is. Introduce every equation within a
sentence, punctuate it as part of that sentence, and define each symbol at first use. Lists and
tables are allowed here for genuine inventories such as parameters, datasets or protocol steps.

**Results.** Subsection headings state findings as declarative sentences. The first paragraph
summarises the approach. Every later paragraph opens with the question it answers, presents the data
and the logic, and ends with the answer (Mensh & Kording rule 7). Report effect sizes with their
uncertainty and the comparison, with the figure reference in parentheses after the claim. Interpret
only as far as the immediate claim; the broader meaning belongs in the discussion.

**Discussion.** The first paragraph answers the question from the introduction and says how the
answer fills the gap. Each later paragraph takes one strength or weakness, sets it against the
literature, and says what it means for the claim (Mensh & Kording rule 8). Limitations are specific
threats with their consequences, and future work is the specific next experiment. The last paragraph
returns to the opening problem with the resolution from OCAR, which mirrors the opening with what is
now known (Schimel).

**Conclusion** (only if the venue requires one). One paragraph that states what is now known or
possible and under what conditions. It must not repeat the abstract.

**Figure and table captions.** `figures.md` Part 6 is the authority, and this file adds only the
prose rules. The first sentence states the finding the figure supports (Mensh & Kording rule 7).
Then, panel by panel, comes what is plotted against what, the encodings the figure does not define
itself, the statistics behind every mark (the statistic, the exact n, what n counts and what varied
between repeats, per `figures.md` Part 4), one sentence on what to see, and the provenance. Every
caption can be understood without the main text, and none opens with "This figure shows".

### 1.5 Methods paper versus research paper

| Element | Research paper | Methods paper |
|---|---|---|
| Central claim | A finding about the world: X causes, sets or explains Y. | A capability: the method does X under conditions C, which existing methods cannot, or it does X better by a stated margin. |
| The gap | What is not known, and why knowing it matters. | What existing methods cannot do, for which users, and what that costs them. |
| Positioning | Prior findings and the specific unknown they leave. | The closest existing methods by name, and the precise difference: the assumption removed, the cost cut, the accuracy gained, the scope widened (Editage; Nature Methods 2022). |
| What must be shown | Evidence that answers the question, controls, and alternatives ruled out. | Validation against ground truth or a gold standard, on simulated data and on real data; a head-to-head benchmark on the same data and metrics against the current best method, a simple baseline and the most widely used method, with competitors tuned as carefully as the new method (Weber et al. 2019); the regime where the method loses; runtime and resources; code and data availability. |
| Results order | Question by question, each answered. | Validation, then benchmark, then an application that demonstrates use. The application is never the main event, or it becomes a research paper (Nature Methods 2022). |
| Discussion | What the answer changes, and its limits. | When to use the method and when not to, its assumptions and failure modes, and what it enables next. |
| Abstract results | Effect sizes for the main findings. | The margin over named baselines on named benchmarks, the cost, and availability. |

---

## Part 2 — Rewrites

Each pair has the same content. The examples are illustrative, and their numbers are invented.

### 2.1 Introduction of a research paper

Bad:

```latex
In recent years, nanoporous metals have garnered significant attention due to their unique
properties. Notably, their high surface-to-volume ratio plays a crucial role in catalysis, sensing,
and energy storage. However, understanding their mechanical behavior remains a challenge:
experiments are costly; simulations are limited; and theory is incomplete. To address this gap, we
present a comprehensive study that delves into the intricate interplay between ligament size and
strength. Our key contributions are as follows:
\begin{itemize}
  \item \textbf{Simulations:} We perform large-scale molecular dynamics simulations.
  \item \textbf{Scaling law:} We identify a novel scaling law.
  \item \textbf{Insights:} We provide valuable insights for materials design.
\end{itemize}
```

Good:

```text
Nanoporous gold is stronger than its ligament size should allow. Bulk gold yields at about 50 MPa,
yet compression tests on nanoporous samples with 40 nm ligaments give values near 200 MPa, and the
Gibson–Ashby scaling that describes most open-cell foams accounts for the difference only if each
ligament is assumed to be several times stronger than bulk gold. That assumption is hard to test,
because a single ligament cannot be loaded in isolation and the network bends, twists and densifies
at the same time. We therefore simulated the compression of 18 nanoporous gold samples with
ligament diameters from 3 to 40 nm and tracked the stress carried by individual ligaments while the
network yielded. The ligaments follow the size–strength law of isolated gold nanowires, and that
law, inserted into Gibson–Ashby scaling, reproduces the measured network strength within 15% over
the whole range.
```

The first sentence states a puzzle instead of the attention a topic receives. Each later sentence
opens with something the previous one ended on (the strength gap, the assumption, the difficulty of
testing it), and the paragraph turns on *yet* and *therefore* only where the logic turns. The
contributions list became the last two sentences, which say what was done and what was found.

### 2.2 Results paragraph

Bad:

```latex
\textbf{Effect of temperature.} Figure 3 shows the results of our temperature sweep. Several key
observations emerge: First, the diffusion coefficient increases with temperature. Second, the
activation energy is 0.42 eV. Third, the Arrhenius fit is excellent ($R^2 = 0.99$). Notably, these
findings underscore the robustness of our approach, highlighting its potential for broader
applications. Overall, the results demonstrate that temperature plays a pivotal role in diffusion.
```

Good:

```text
If interstitial hops took over at high temperature, the Arrhenius plot would bend upward. It does
not. Between 600 and 1100 K the diffusion coefficient rises by three orders of magnitude along a
single line (Fig. 3a), with an activation energy of 0.42 ± 0.02 eV. That value matches the vacancy
migration barrier computed independently by the nudged elastic band method (0.44 eV, Table 2) and
lies far below the 1.1 eV barrier for interstitial hops, so vacancies carry the transport across
the whole range and no crossover occurs below the melting point.
```

The paragraph opens with the question the data answer, so the reader knows why the numbers matter
before reading them. A short sentence lands the answer, and a long one carries the reasoning from
measurement to mechanism in a single chain. The three "observations" were never independent: they
were one argument, and now they read as one.

### 2.3 Discussion with stacked hedges

Bad:

```text
These results may potentially suggest that soil warming could possibly accelerate carbon loss. It
is important to note that our study has several limitations. Firstly, the sample size was
relatively small. Secondly, the duration was limited. Despite these limitations, our findings
provide valuable insights into the complex dynamics of soil carbon. In summary, this work paves the
way for future research in this critical area.
```

Good:

```text
Warming by 4 °C raised soil respiration by 28% in the first year, but the effect fell to 9% by the
third, and the carbon stock declined only in the top 10 cm. A labile pool that warming depletes
before the microbes run short of substrate would produce exactly this decline, and it argues against
extrapolating first-year fluxes to decadal losses, as several land models do. Three years at one
site cannot show whether the attenuation persists, and with eight plots per treatment we could
detect a change in carbon stock of 6% but not a smaller one. The alternative explanation, microbial
acclimation, predicts that the warming response recovers once fresh litter arrives, so the next
three years of the same plots will tell the two apart.
```

One hedge remains, carried by "argues against", and it sits on the inference rather than on the
measurement. The limitations became specific threats (duration, statistical power) with their
consequence for the claim, and "future research" became the experiment that decides between two
named explanations.

### 2.4 Positioning in a methods paper

Bad:

```text
Existing methods for single-cell clustering suffer from several limitations: they are slow, they
require manual tuning, and they fail on rare cell types. In this paper, we propose FastClust, a
novel, efficient, and robust framework that not only addresses these challenges but also sets a new
standard for the field. Unlike prior work, FastClust leverages a cutting-edge graph-based approach
to seamlessly handle datasets of any size.
```

Good:

```text
Leiden clustering is the default for single-cell RNA sequencing because it scales to millions of
cells, but its resolution parameter sets one granularity for the whole dataset, so populations
smaller than about 1% of cells merge into their neighbours unless the analyst raises the resolution
and splits the large populations instead. Methods that adapt the resolution locally recover rare
populations, but their cost grows quadratically with the number of cells and they need more than a
day for a million. FastClust adapts the resolution in each neighbourhood from the local density of
the nearest-neighbour graph, which keeps the cost linear. On six annotated atlases it recovered
populations of 0.1–1% of cells with an F1 score of 0.81, against 0.52 for Leiden at its best single
resolution and 0.79 for the best local method, and it clustered 1.3 million cells in 14 minutes
where that method needed 31 hours.
```

The good version names the method it competes with and the exact mechanism of its failure, names
the second family and its exact cost, and states the new method's difference as a mechanism rather
than an adjective. Every claim of superiority now carries a benchmark, a number and a baseline.

### 2.5 Staccato

This is the pattern of recent models: no colons, no lists, and the logic still cut apart, this time
by full stops.

Bad:

```text
We trained the potential on 12,000 structures. Training took six hours. The validation loss
plateaued after 40 epochs. This is expected. We then evaluated forces on held-out structures. The
error was 38 meV/Å. This is below our target. The potential is therefore accurate enough for
molecular dynamics.
```

Good:

```text
We trained the potential on 12,000 structures for six hours, and the validation loss stopped
improving after 40 epochs, as expected for a training set of this size. On held-out structures the
force error was 38 meV/Å, below the 50 meV/Å that our molecular dynamics runs need to keep the
energy drift under 1 meV per atom per nanosecond.
```

Eight sentences of about seven words became two of about thirty. The target, which the bad version
never states, now explains why 38 meV/Å is enough, so the reader no longer has to take "accurate
enough" on trust.

### 2.6 Overcorrection

An agent told to remove lists and colons can produce something worse: decoration and forced
transitions in place of the structure it removed.

Bad:

```text
Intriguingly, the story of the catalyst unfolds in three acts. Moreover, the first act begins with
adsorption, as methane gracefully settles onto the palladium. Furthermore, the second act sees the
C–H bond yield. Additionally, the final act brings the departure of the methyl group. Thus, a
remarkable choreography of atoms emerges.
```

Good:

```text
The reaction proceeds in three steps (Fig. 4): methane adsorbs on the Pd site, the first C–H bond
breaks with a barrier of 0.71 eV, and the methyl group desorbs. Cleavage is slower than the other
two steps by a factor of 10^4 at 500 K, so the turnover rate depends on the cleavage barrier and
hardly at all on how strongly methane adsorbs.
```

Here the colon is correct, because the clause before it is complete and what follows is exactly the
three steps it promised. The content really has three items, so the triad stays. What makes the
paragraph worth reading is the second sentence, which says which step controls the rate and why that
matters.

### 2.7 Abstract of a methods paper

Bad:

```text
Single-cell clustering is a crucial task in computational biology. However, existing methods face
significant challenges. In this work, we introduce FastClust, a novel and comprehensive framework
for scalable and accurate clustering. Extensive experiments demonstrate that FastClust outperforms
state-of-the-art methods across multiple benchmarks. Our results highlight the potential of
FastClust to transform single-cell analysis.
```

Good:

```text
Graph-based clustering of single-cell RNA-sequencing data uses one resolution for the whole dataset,
so rare cell populations merge into abundant ones, and the methods that adapt the resolution
locally cost too much for atlases of a million cells. We present FastClust, which sets the
resolution in each neighbourhood from the local density of the nearest-neighbour graph at a cost
linear in the number of cells. On six annotated atlases FastClust recovered populations of 0.1–1% of
cells with an F1 score of 0.81, against 0.52 for Leiden and 0.79 for the best local method, and it
clustered 1.3 million cells in 14 minutes instead of 31 hours. Rare populations can therefore be
found in atlas-scale data without hand-tuning a resolution for each one. FastClust is open source.
```

### 2.8 Caption

The caption follows the order and the statistics rules of `figures.md` (Part 0 rules 7, 8 and 15,
Part 4 and Part 6), and the figure it describes is one that standard accepts, with every seed shown
as a point and no bar of means.

Bad:

> Figure 2: Results of our method. This figure showcases the comprehensive comparison of our
> approach with baselines, highlighting its superior performance. Bars: mean ± s.d.

Good:

> **Figure 2. FastClust recovers rare populations that Leiden merges.** (a) F1 score for populations
> below 1% of cells on each of six annotated atlases, for FastClust, Leiden at its best single
> resolution and the best local-resolution method. Each point is one of n = 10 independent runs per
> method and atlas, which differ in the random seed for the approximate nearest-neighbour search and
> for the node order of the optimisation, and the black mark with its bar is the mean with a 95%
> confidence interval (t distribution, 9 degrees of freedom). FastClust lies above both baselines on
> every atlas, and its ten runs spread less than those of Leiden. (b) Wall-clock time against the
> number of cells, both on logarithmic axes, one run per point on a single 32-core node. The
> FastClust line has slope 1.0, so its cost grows linearly with the number of cells. Atlas versions
> and seeds are listed in Supplementary Table 2.

The title sentence states the claim. Each panel then says what is plotted against what, the
statistics name the mark, the exact n, what n counts and what varied between runs, one sentence per
panel tells the reader what to see, and the last sentence gives provenance.

---

## Part 3 — The revision pass

An editing agent runs these passes in order over every draft, and over every imported paper it is
asked to improve. Each pass reads the whole text for one thing, because a reader who looks for
everything at once finds the surface problems and misses the structural ones. The early passes
outrank the late ones: there is no point polishing a sentence in a paragraph that should not exist.

1. **Story.** From the draft alone, write the four OCAR sentences and the ABT line. If you cannot,
   or if they differ from what the authors intended, fix the structure before anything else, and
   say so in the report.
2. **Paragraphs.** Write each paragraph's point as one sentence in a margin list. Check that each
   point follows from the one before and sets up the one after, that no point appears twice, and
   that each paragraph moves from context to its point. Merge, split, reorder or cut.
3. **Linkage.** For each pair of adjacent sentences, check that the second begins with something
   the first established. Move old information to the topic position and new information to the
   stress position. Delete every connective the linkage has made redundant, and add the precise
   connective wherever the relation is still hidden. Remove every paragraph-initial additive
   connective.
4. **Shape.** Turn every list in a prose section into sentences that state how the items relate.
   For each remaining colon, semicolon and dash, confirm it has the one job Part 0 rule 7 allows;
   otherwise rebuild the sentence rather than swapping in another mark. Remove inline bold headers.
5. **Specificity.** Attach a number, condition, comparison or citation to every claim, and delete
   every verdict of importance that is not followed by its consequence.
6. **Certainty.** One hedge per inference, none on measurements, and every limitation stated with
   its consequence.
7. **Words.** Replace every banned word with its move from Part 1.1, turn hidden actions back into
   verbs, restore *is*, and make one term per concept consistent across the paper.
8. **Rhythm.** Read each paragraph aloud. Join staccato runs that belong to one thought, split
   sentences with more candidates for emphasis than stress positions, and do not add variety for
   its own sake.
9. **Gate.** Run `python3 craft/prose_lint.py paper.tex`. Fix every FAIL at its cause, the way the
   passes above describe, and never by swapping a flagged word for its synonym. A WARN is a question
   to answer, not an order.
10. **Integrity.** Compare the edited text with the original. Every number, claim strength,
    citation and result must be unchanged. List each place where you wanted to change the science
    and did not, so that the human validator can decide.

For an imported human paper, the passes are diagnostic first: run them, report what you found, and
change only what breaks a rule, keeping the author's terms, voice and preferences wherever they do
not. Then hand over a report that says what you changed and why, the linter output before and after,
and what you left alone on purpose.

---

## Part 4 — The linter

```text
python3 craft/prose_lint.py paper.tex [more.tex notes.md ...]
python3 craft/prose_lint.py --summary drafts/
```

`prose_lint.py` is stdlib-only Python 3. It reads `.tex` and `.md` files, or every such file under a
directory. Before counting, it drops the LaTeX preamble, comments, inline and display math (replaced
by a placeholder word so that sentences still parse), figure, table, algorithm and verbatim
environments, citations, references and labels, footnotes and the bibliography; in Markdown it drops
front matter, code, math, tables, link targets and any references section. It then measures each file
against the gates below and prints a report with a `file:line` for every finding. The exit status is
1 when any gate fails, 2 on a usage error, and 0 otherwise.

| Gate | Limit | Derived from |
|---|---|---|
| Colons per 1,000 words | 3.0 | Human academic 1.98, human general 3.8, AI drafts 9.6 |
| Label colons ("Key result: ...") | 0 | Part 0 rule 7 |
| Semicolons per 1,000 words | 3.0 | Human academic 3.87 including citation separators, which the linter strips |
| Dashes per 1,000 words | 1.0 | 4.2% of human Discussion sections had any; models 3–11 per 1,000 |
| Lists in prose sections | 0 | Pangram 3 vs 28 per 10,000 words |
| Bold or run-in headers in prose sections | 0 | Pangram bold 2 vs 65 per 10,000 words |
| Banned words and phrases | 0 | Part 1.1 |
| Watch words per 1,000 words | 3.0 | Sum of human per-word rates for the watch list |
| Negative parallelisms | 0 | Part 0 rule 14 |
| Reflexive triads of abstract words per 1,000 words | 1.0 | Pangram triads 0.5 vs 1.9 per 1,000 |
| Significance tails (", highlighting ...") per 1,000 words | 1.0 | Participial clauses 2–5× human (Reinhart) |
| Stacked hedges | 0 | Part 0 rule 11 |
| Summary closers | 1 | Part 0 rule 12 |
| Additive paragraph openers and connective chains | 0 | Part 0 rule 4 |
| Sentences opening with any connective | 15% | Twice the human 7.5% |
| Sentences opening with an additive connective | 3% | *furthermore* ×3, *additionally* ×2 in AI rewrites |
| Mean sentence length (at least 15 sentences) | 15–32 words | Human academic 24–27; recent chat output 10–12 |
| Sentence-length CV (at least 15 sentences) | 0.35–0.55 | Human 0.40–0.45; AI 0.32–0.38 by default, 0.55–0.58 when told to vary |
| Flagged paragraphs (uniform CV < 0.20, staccato mean < 12, overloaded mean > 40) | 25% of paragraphs with 4+ sentences | Part 0 rule 8 |
| Nominalisations per 1,000 words | warning above 75 | Human 58, AI 75 (TextPulse, same suffix count) |
| First person in drafts over 1,000 words | warning at 0 | Human 4.3, AI 2.2 per 1,000 |

For short files the count limits scale with length but never drop below one occurrence, so a
200-word abstract may contain one colon and fails at two. Prose sections are everything except
methods, materials, setup, protocol, implementation, notation, appendix, supplementary,
availability and other administrative sections, where lists and run-in headers are allowed. The report also prints the ratio of *but* to *and* times 100, which is Olson's
narrative index, as information only, since no validated threshold exists for scientific prose.

The linter cannot judge the things that matter most: whether the paper tells one story, whether each
paragraph makes one point, whether a sentence starts with old information. Passing it is necessary
and nowhere near sufficient, and a draft that passes because its words were swapped for synonyms
has failed rule 16. Shaib et al. (2025) found that the expert judgement of "slop" tracks coherence
and relevance, which no standard text metric captured.

---

## Part 5 — What the evidence says about getting models to comply

These notes are for whoever builds the writing and editing prompts.

**Ban lists alone become whack-a-mole.** Models swap a banned word for its synonym and a banned dash
for a colon or a semicolon (Zavus 2026), and some models keep producing em dashes even under an
explicit prohibition (Freeburg 2026). That is why every rule here states a move rather than only a
prohibition, and why the linter gates structure as well as vocabulary.

**Instructions overshoot.** Told to vary sentence length, use plain words and avoid connective
openers, four flagship models went past the human value on every named property: the CV of sentence
length rose to 0.58 against a human 0.40, the reading grade fell 6.6 points below the journals', and
connective openers vanished (TextPulse 2026). Give target bands, never "more" or "less".

**Exemplars beat descriptions.** Few-shot prompting with real passages raised style-matching
accuracy up to 23.5-fold over zero-shot (arXiv 2509.24930). Give writing agents two or three strong
paragraphs from recent papers in the target venue as anchors for rhythm and register, and tell them
not to copy content.

**A model does not reliably fix its own prose.** Self-editing breaks down at paragraph length, and
the best automatic detection of problem spans, prompted with examples of expert edits, reached a
precision of 0.46 against 0.57 agreement between experts (Chakrabarty et al. 2025). Run the editor
as a separate agent, preferably on a different model from the writer, drive it with the pass order
in Part 3 and the edit categories, and gate it with the linter. Expert edits are preferred over LLM
edits, which are preferred over no edits.

**Prompting does not reach the token level.** Even prompts that moved surface statistics into the
human range left every text detectable by a classifier (TextPulse 2026), and in-context imitation was
strongly disfavoured by expert readers while fine-tuned imitation was preferred (Chakrabarty,
Ginsburg & Dhillon 2025). The aim of this standard is prose that serves the reader, not evasion of
detectors. What readers believe about LLM involvement shapes how they rate a text, whatever its actual
source (CHI 2026), so disclose AI involvement as each venue requires.

**Content failures outrank style failures.** In an evaluation of Sakana's AI Scientist, the papers
had a median of five citations, placeholder text and hallucinated numbers (Beel et al. 2025), and at
Agents4Science fully AI-driven submissions made up 23% of the papers submitted but 15% of those
accepted. No prose rule repairs an unsupported claim, which is why rule 16 sends every change to the
science to the human validator.

---

## Part 6 — Sources

Evidence on LLM prose:

- [Kobak et al. 2025, Delving into LLM-assisted writing in biomedical publications through excess vocabulary, Science Advances 11:eadt3813](https://www.science.org/doi/10.1126/sciadv.adt3813) — 15.1M PubMed abstracts; at least 13.5% of 2024 abstracts LLM-processed, up to 40% in some subcorpora; 379 excess style words in 2024, 66% verbs
- [Liang et al. 2025, Quantifying large language model usage in scientific papers, Nature Human Behaviour 9:2599](https://www.nature.com/articles/s41562-025-02273-8) — 1.12M papers; up to 22% LLM-modified in computer science, 9% in mathematics and the Nature portfolio
- [Geng & Trotta 2025, Human-LLM coevolution: evidence from academic writing](https://arxiv.org/abs/2502.09606) — *delve* fell once flagged, *significant* and *additionally* kept rising, *is* and *are* declining
- [Juzek & Ward 2025, Why does ChatGPT "delve" so much?](https://arxiv.org/abs/2412.11385) — 21 focal words; evidence consistent with RLHF as a cause
- [Reinhart et al. 2025, Do LLMs write like humans? Variation in grammatical and rhetorical styles, PNAS 122:e2422455122](https://www.pnas.org/doi/10.1073/pnas.2422455122) — participial clauses 2–5×, nominalisations 1.5–2×, noun-heavy style from instruction tuning
- [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) — inflated significance, -ing analyses, negative parallelism, rule of three, copula avoidance, hedging disclaimers, inline-header lists; accessed December 2026
- [Pangram, 9 signs of AI writing, backed by data](https://www.pangram.com/signs-of-ai-writing) — per-10,000-word rates for markdown, bold, em dashes, bullet lists, triads and "not just X but Y"
- [TextPulse 2026, Stylometric fingerprints of AI rewriting](https://textpulse.ai/research/textpulse-style-fingerprints-2026.pdf) — 60,786 academic human–AI pairs; punctuation, nominalisation, first person and connective rates (industry report)
- [TextPulse 2026, Sentence-length burstiness in AI rewriting](https://textpulse.ai/research/ai-burstiness-sentence-length) — CV 0.449 human vs 0.376 AI; 79.3% of rewrites flatter
- [TextPulse 2026, Do AI models speak human? Prompting vs tuning](https://textpulse.ai/research/do-ai-models-speak-human) — instructed models overshoot human values (industry report with a conflict of interest)
- [Zavus 2026, How to make AI writing sound human](https://zavus.ai/guides/make-ai-writing-sound-human/) — colons 9.6 vs 3.8 per 1,000 words in drafts; ban lists produce substitution (industry study)
- [Freeburg 2026, The last fingerprint: how markdown training shapes LLM prose](https://arxiv.org/abs/2603.27006) — em-dash rates for twelve models against a human 3.23 per 1,000 words
- [Em-ergence of the em-dash in medRxiv preprints (2026)](https://arxiv.org/abs/2606.29540) — 69,632 preprints; Discussions with an em dash rose from 4.23% to 11.58%, and to 20.3% in 2025
- [How ChatGPT writes scientific titles in medical research, JMLA 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13367301/) — colons in 100% of generated titles vs 30% of human ones
- [Paech et al. 2025, Antislop](https://arxiv.org/abs/2510.15061) — some patterns over 1,000× human frequency; "It's not X, it's Y" up to 6.3×; suppression by sampling and fine-tuning
- [Shaib et al. 2025, Measuring AI "slop" in text](https://arxiv.org/abs/2509.19163) — taxonomy of density, relevance, coherence, repetition, templatedness, verbosity
- [Chakrabarty, Laban & Wu 2025, Can AI writing be salvaged? CHI 2025](https://arxiv.org/abs/2409.14509) — seven edit categories; awkward word choice 28%, poor sentence structure 20%, redundant exposition 18%, cliché 17%
- [Sourati et al. 2026, The shrinking landscape of linguistic diversity in the age of LLMs, Nature Human Behaviour](https://www.nature.com/articles/s41562-026-02550-0) — LLM rewriting cuts writing-complexity variance by 21–50%
- [Gao et al. 2023, Comparing scientific abstracts generated by ChatGPT to real abstracts, npj Digital Medicine 6:75](https://www.nature.com/articles/s41746-023-00819-6) — reviewers caught 68%; suspected abstracts "vaguer and more formulaic"
- [LLM or human? Perceptions of trust and quality in research summaries, CHI 2026](https://arxiv.org/abs/2601.15556) — LLM-edited abstracts rated best, fully generated ones worst
- [How well do LLMs imitate human writing style? (2025)](https://arxiv.org/abs/2509.24930) — few-shot prompting up to 23.5× better style matching than zero-shot
- [Chakrabarty, Ginsburg & Dhillon 2025, Readers prefer outputs of AI trained on copyrighted books over expert human writers](https://arxiv.org/abs/2510.13939) — experts disfavour in-context imitation, prefer fine-tuned imitation
- [Beel, Kan & Baumgart 2025, Evaluating Sakana's AI Scientist](https://arxiv.org/abs/2502.14297) — median five citations, placeholder text, hallucinated results
- [Exploring the use of AI authors and reviewers at Agents4Science (2025)](https://arxiv.org/abs/2511.15534) — fully AI-driven work 23.3% of submissions, 14.9% of accepted papers
- [The Fading "AI tone": a quantitative analysis of LLM writing style (Baidu)](https://intl.cloud.baidu.com/en/article/11864765) — newer models: em dashes from about 15 to under 1 per 1,000 words, mean sentence about 10 words

How strong scientific prose works:

- [Gopen & Swan 1990, The science of scientific writing, American Scientist 78:550](https://www.usenix.org/sites/default/files/gopen_and_swan_science_of_scientific_writing.pdf) — topic and stress positions, old before new, semicolons and colons as secondary stress positions
- [Mensh & Kording 2017, Ten simple rules for structuring papers, PLOS Computational Biology 13:e1005619](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1005619) — one contribution, C-C-C, no zig-zag, same word for same concept, abstract and section structure
- [Schimel 2012, Writing Science (Oxford University Press); OCAR exercise](https://schimelwritingscience.wordpress.com/2021/10/06/writing-science-getting-started-group-exercise/) — opening, challenge, action, resolution; lead–development
- [Olson, the ABT and the Narrative Index](https://www.scienceneedsstory.com/2016/02/22/23-the-narrative-index-1-a-new-communications-tool/) — And–But–Therefore; AAA and DHY; buts per and ×100
- [Hillier, Kelly & Klinger 2016, Narrative style influences citation frequency in climate change science, PLOS ONE 11:e0167983](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0167983)
- [Pinker 2014, The Sense of Style (Viking)](https://davidlabaree.com/2021/07/08/pinker-why-academics-stink-at-writing/) — classic style, the curse of knowledge, metadiscourse, arcs of coherence
- [Sword 2012, Stylish Academic Writing (Harvard University Press)](https://blogs.lse.ac.uk/politicsandpolicy/academic-success-stylish-writing-sword/) and [Zombie nouns](https://www.lsu.edu/hss/english/files/university_writing_files/item51054.pdf); [Writer's Diet guide](https://www.helensword.com/writers-diet-user-guide)
- [Williams & Bizup, Style: Lessons in Clarity and Grace](https://experiencemachines.substack.com/p/the-best-book-on-writing-is-style) — characters as subjects, actions as verbs, cohesion
- [Plavén-Sigray et al. 2017, The readability of scientific texts is decreasing over time, eLife 6:e27725](https://elifesciences.org/articles/27725)
- [Hedging in academic writing (CASRAI)](https://casrai.org/guides/hedging-in-academic-writing) — hedges, boosters, calibrating certainty

Methods papers:

- [Nature Methods 2022, What makes a Nature Methods paper](https://www.nature.com/articles/s41592-022-01558-4)
- [Weber et al. 2019, Essential guidelines for computational method benchmarking, Genome Biology 20:125](https://genomebiology.biomedcentral.com/articles/10.1186/s13059-019-1738-8)
- [Editage, How to write a methodological paper](https://www.editage.com/blog/how-to-write-a-methodological-paper-structure-format-examples/)
