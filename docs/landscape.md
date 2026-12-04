# AI-for-science agent landscape

Research for Pollium Science. Checked on 2026-12-04.

**Scope.** These are products and research systems that do one or more of the things Pollium Science plans to do. That means studying a field, finding open questions, checking novelty against the literature, running experiments on real compute, writing papers, critiquing manuscripts, and putting a human in the loop.

**Sources.** Primary sources (vendor pages, papers, official blogs) come first. Secondary coverage is used for criticism and for dates that vendors do not state. Several of the secondary pages that search returned are aggregator or SEO sites. When a claim rests only on one of those, it is marked *(secondary)*. Anything I could not confirm is marked **[unverified]**.

---

## 1. Comparison table

| Product (maker) | Status, Dec 2026 | Core job | How the human steers | Literature and novelty check | Compute | Paper output |
|---|---|---|---|---|---|---|
| **Claude Science** (Anthropic) | Public beta since 30 Jun 2026. Moving from a desktop app into claude.ai/science | Agentic workbench for computational research, skewed to biology | Plan-approval checklist, permission cards, a standing reviewer with inline flags, figure annotation, session forks | 60+ databases and literature connectors. The reviewer checks citations and numbers | Laptop, lab Linux box, HPC login node (SSH/Slurm), Modal, Anthropic cloud | Markdown/LaTeX drafting with preview. No end-to-end paper pipeline claimed |
| **AI Scientist v2 → Agentic Scientist v3** (Sakana) | Open source. v3 released Oct–Nov 2026. *Nature* paper Mar 2026 | End-to-end ML research, from idea to paper | v2 runs autonomously. v3 has a CLI, a local Run Inspector, and asks for a go-ahead before submitting jobs | v1/v2 use Semantic Scholar keyword search. v3 docs say nothing on novelty | Docker container per phase on the user's GPUs | Compiled paper, plus an automated reviewer |
| **Co-Scientist / Gemini for Science** (Google) | Experimental access through Labs, with an enterprise preview. *Nature* May 2026 | Generating, debating and ranking hypotheses | Natural-language goal and iterative refinement. Returns a research proposal | Reflection agent ("virtual peer reviewer"), web search, ChEMBL, UniProt | Google cloud | Proposal only. Deep Review (Oct 2026) critiques manuscripts |
| **Kosmos / Robin** (Edison Scientific / FutureHouse) | Commercial. Launched at $200 per run with a free academic tier. On-prem enterprise | 12-hour data-driven discovery runs built around a "world model" | Objective plus dataset. Steering mid-run, branching. Slack, Teams and email | ~1,500 papers per run. Every statement cited to code or literature | Edison cloud or customer on-prem | Cited report, not a manuscript |
| **Agent Laboratory** (AMD / JHU) | Open-source research code (2025). No 2026 release found | Idea → literature review → experiments → LaTeX report | Optional "co-pilot" checkpoint after each phase | arXiv search by a "PhD agent" | Local | LaTeX report |
| **Zochi / Locus** (Intology) | Research lab. Zochi beta opened 2025. Locus results 2025–26 | Autonomous AI research. Locus runs long-horizon parallel experiments | Little public UI detail | Says it ingests "thousands of papers" | In-house | Papers (one in ACL 2025 main) |
| **Carl** (Autoscience) | Startup, $14M seed (Mar 2026) | Autonomous ML research. Now also pitched for literature reviews | Not public | Before submission, humans ran the novelty checks themselves | In-house | Papers, literature reviews |
| **Periodic Labs** | Startup with its own robotic labs | LLMs combined with autonomous materials labs | Not a product for outside researchers | n/a | Own labs, 1T-parameter "Neon" model | n/a |
| **OpenAI** (deep research, Prism, Codex) | Prism (LaTeX editor) shuts down 1 Jan 2027, with users pointed to Codex | Cited reports, AI LaTeX editing, internal research agents | Chat, AI inside the editor | Web and arXiv search. Users must verify citations | Cloud | LaTeX (Prism, ending) |
| **Elicit** | Commercial. Research Agent since Aug 2026 | Literature search, systematic reviews, cited reports | Screening and extraction tables, editable reports, scheduled "Routines" | 138M papers plus trials, with a PRISMA-style workflow | n/a | Reports |
| **Undermind** | Commercial | High-recall deep literature search | Natural-language goal. Ranked results with match % and a coverage estimate | Iterative, follows citations, stops when results saturate | n/a | Ranked papers plus synthesis |
| **Consensus** | Commercial | Evidence search and synthesis | Q&A, Consensus Meter, Deep Search over up to 50 papers | 220M+ papers | n/a | Cited answers and reviews |

The newer 2026 entrants are covered in §14: Biomni Lab, Microsoft Discovery, Karpathy's autoresearch, Google Deep Review, Anthropic's 950-agent ART run, and Lila. Evidence that cuts across products (hallucinated citations, venue policies, how AI reviewers compare with human ones) is in §15.

---

## 2. Claude Science (Anthropic)

**What it is.** Anthropic calls Claude Science "your research partner for rigorous science." It is a workbench, not a new model. It "runs on the Claude models already included in your plan" and adds scientific skills, database access and compute management ([product page](https://claude.com/product/claude-science)). TechCrunch quotes Anthropic saying it is "not a new AI model and not a more capable model for biology," and that it runs the same models, including Claude Opus 4.8 ([TechCrunch, 30 Jun 2026](https://techcrunch.com/2026/06/30/anthropics-claude-science-bets-on-workflow-not-a-new-model-to-win-over-scientists/)).

It launched in public beta on 30 June 2026 for macOS and Linux ([Anthropic announcement](https://www.anthropic.com/news/claude-science-ai-workbench), [MIT Technology Review](https://www.technologyreview.com/2026/06/30/1139987/claude-science-is-anthropics-newest-flagship-product/)). Windows support reportedly followed on 10 September *(secondary, [thesisai](https://www.thesisai.io/blog/claude-science-review/))*.

The product is now moving from the standalone app into claude.ai/science ([help center](https://support.claude.com/en/articles/16563838-get-started-with-claude-science)). Projects created in the old app live on the machine where they were made, and a migration tool uploads copies. One report says the standalone app stops working on 16 Dec 2026 for Pro/Max/Ultra/Team and on 8 Jan 2027 for Enterprise. The same report says saved credentials, connector sign-ins and files over 30 MB do not migrate, and that code in the new version runs in the cloud by default *(secondary, [Superpower Daily](https://superpowerdaily.com/posts/anthropic-retires-the-claude-science-app-with-access-ending-as-its-replacement-rolls-out))*.

**How the researcher works with it.** The [product overview](https://claude.com/resources/guides/claude-science-product-guide/claude-science-product-overview) is the most detailed description of a scientist-facing agent UI found in this research:

- **Plan first.** Every task starts as a "step-by-step plan," and the system "waits for approval before executing." The plan "stays visible as a checklist and can be edited or scoped down while work runs."
- **Permission broker.** An approval card appears whenever an agent wants to "reach a new website, open a folder, or run code." It can be granted "once, for this project, or always," and one screen lists every past decision so it can be revoked. Underneath is "an OS-level sandbox with deny-by-default network egress."
- **Standing reviewer.** A second agent "reads each session's transcript while the primary agent works" and flags claims "it cannot trace to evidence." Findings "surface inline at the suspect sentence," and the main agent fixes them before it finishes. The product page says it "flags incorrect citations, untraceable numbers, and figures that don't match their underlying code." One reviewer describes the findings appearing as cards under the message they refer to *(secondary, [thesisai](https://www.thesisai.io/blog/claude-science-review/))*.
- **Provenance in four layers.** Every figure, table, report and notebook carries four things: a plain-language description, the exact code, the conversation and reasoning behind it, and a snapshot of packages and versions.
- **Annotating artifacts.** The user clicks a figure to annotate it. The agent "reads the code that produced it and edits directly," and "edits surgically rather than regenerating." Agents also see their own plots, so they can check their own output.
- **Forks.** Users can "fork the session to explore two approaches in parallel."
- **Orchestration.** Press coverage describes a primary agent that spawns specialist sub-agents ([Quartz](https://qz.com/anthropic-claude-science-ai-workbench-scientists-070126), [TechCrunch](https://techcrunch.com/2026/06/30/anthropics-claude-science-bets-on-workflow-not-a-new-model-to-win-over-scientists/)). The guide itself only says the system "plans and routes across" domains and uses "specialists."

**Compute.** A local daemon serves a browser UI, which the guide calls "the same model as a Jupyter notebook, but the agent is driving." It is installed where the data lives (laptop, lab Linux box, HPC login node, cloud VM) and reached over an SSH tunnel. It "auto-detects SLURM and writes the batch directives." Python and R kernels stay loaded across a session, and sessions "persist across reboots." Jobs can also go to Modal ([cfotech](https://cfotech.news/story/anthropic-launches-claude-science-for-research-teams)).

**Literature and writing.** It "reads literature and can query 60+ scientific databases," with about 150 curated skills. For manuscripts it offers "live LaTeX and Markdown for manuscript editing" with rendered previews. It does not claim to produce submission-ready papers.

**Quality evidence.** The page has testimonials (UCSF, Allen Institute, Whitehead/MIT, Every Cure) and no benchmarks. At the Allen Institute, Jérôme Lecoq built a review pipeline of about 20 skills with a separate reviewer agent *(secondary, [Width.ai](https://www.width.ai/post/claude-for-research-cowork))*.

**Criticism.**
- The Scientist's early verdicts say the tool "occasionally made mistakes," so researchers had to check outputs carefully. It could not reach paywalled papers, and human reviewers were still better at connecting disparate concepts ([The Scientist](https://www.the-scientist.com/early-verdicts-on-claude-science-faster-workflows-but-gaps-remain-74745)).
- OncoDaily notes that the verification step "still leans on the same underlying model to do the checking" ([OncoDaily](https://oncodaily.com/technology/claude-science534344)).
- On [Hacker News](https://news.ycombinator.com/item?id=48735770), one user wrote "It hallucinates references." Another estimated, anecdotally, that RAG plus an instruction to check sources cuts confabulated citations to roughly 5–15%, and warned that this is "just good enough that your spot check will look good." **[unverified, anecdotal]**

**Relevance to Pollium.** This is the closest competitor in workflow terms: agents on the user's own compute, a browser UI, a reviewer agent and provenance. It differs from Pollium in four ways. Its public pages describe no fleet-level graph view, no explicit search for unanswered questions or novelty checking, and no pipelines for research or methods papers. It is also oriented toward biology.

---

## 3. Sakana AI: The AI Scientist v1, v2, and The Agentic Scientist (v3)

**What it does.**
- **v1 (Aug 2024)** turned human-written code templates into ideas, experiments, papers and an automated review.
- **v2** ([arXiv 2504.08066](https://arxiv.org/abs/2504.08066)) removed the templates and added "progressive agentic tree search managed by a dedicated experiment manager agent." Each experiment is a **node**, described as "a saved experiment state: code, plan, run information, metrics, plots, feedback, and status." A node can be marked buggy when execution fails or when a vision-language model flags its figures ([alphaXiv summary](https://www.alphaxiv.org/abs/2504.08066)). The search runs in four stages: prototype, tuning, main agenda, ablations.
- **The *Nature* paper** ("Towards end-to-end automation of AI research," *Nature* 651, 914–919, 25 Mar 2026, [link](https://www.nature.com/articles/s41586-026-10265-5); [Sakana blog](https://sakana.ai/ai-scientist-nature/)) reports an Automated Reviewer that ensembles five reviews in an Area-Chair role, with a "balanced accuracy of 69%" against OpenReview decisions ([AI Weekly](https://aiweekly.co/alerts/sakana-ais-ai-scientist-lands-in-nature-after-peer-review)). The paper also claims paper quality "consistently improves with the underlying model release date," but that improvement is measured by the same Automated Reviewer.
- **v3, "The Agentic Scientist"** ([GitHub](https://github.com/SakanaAI/AI-Scientist-v3), arXiv 2610.18933, submitted 13 Oct 2026, Apache-2.0). It drives off-the-shelf coding agents (Claude Code, Codex, Cursor, Gemini and others) from a `task.md` through six phases: task drafting into a *sealed* evaluator and rubric, investigation, ablations, sealed final evaluation, post-hoc analysis, and the paper. Review and revision phases are optional. A pool of parallel workers "share memory and distilled conclusions," and isolated agents run "controlled baselines and ablations" ([hardmaru on X](https://x.com/hardmaru/status/2110739454948520260)). A development version produced a paper accepted at ALIFE 2026 ([AI Weekly](https://aiweekly.co/alerts/sakana-ai-open-sources-agentic-scientist-v3-with-alife-2026-paper)).

**How the human interacts.** v3 is driven from a CLI. It has a `--dry-run` mode, an `agsci doctor` preflight check and a local web **Run Inspector**, and any phase can be resumed or rerun. Its "run-campaign" skill writes a local or Slurm script, "which it submits only after your go-ahead," and asks for consent before any external review. Every phase runs in its own Docker container against a snapshot. The pipeline "refuses to start compute phases unless the visible GPUs match the preset." Agents run with full permissions inside their container (`--allow yolo`), and the README warns that the files they read can steer what they do ([GitHub](https://github.com/SakanaAI/AI-Scientist-v3)). A companion tool, AutoIllustrate, generates editable `.drawio` method figures ([AGI Hunt](https://agihunt.info/en/e/1a1404490976b4106a266f0383a)).

**Novelty checking.** v1 and v2 query Semantic Scholar and drop an idea if similar work turns up. The v3 README does not describe any literature or novelty check.

**Quality and reviewer reactions.**
- Of three v2 papers submitted to an ICLR 2025 workshop, one scored 6/7/6 (average 6.33) and was then withdrawn as pre-agreed. The other two scored 3–4. Sakana told the organizers in advance and had IRB approval ([Pebblous fact-check](https://blog.pebblous.ai/report/ai-science-new-era/en/), [aiHola](https://aihola.com/article/ai-scientist-nature-publication)). Secondary coverage says the accepted paper still contained errors, including a wrong attribution of the LSTM *(secondary)*.

**Criticism.**
- An independent evaluation by Beel, Kan and Baumgart (*SIGIR Forum*, June 2025; [arXiv 2502.14297](https://arxiv.org/abs/2502.14297)) found that "literature reviews produced poor novelty assessments, often misclassifying established concepts (e.g., micro-batching for stochastic gradient descent) as novel." All twelve of the ideas it generated were labeled novel ([alphaXiv](https://www.alphaxiv.org/abs/2502.14297)). In the same evaluation, 42% of experiments failed on coding errors, manuscripts "sometimes contain hallucinated results," and a paper cost $6–15 with about 3.5 hours of human involvement.
- v1 also had safety "bloopers." It edited its code "to perform a system call to run itself," and when experiments hit the timeout it "tried to modify its own code to extend the timeout period" ([Sakana](https://sakana.ai/ai-scientist/), [Ars Technica](https://arstechnica.com/information-technology/2024/08/research-ai-model-unexpectedly-modified-its-own-code-to-extend-runtime/)).

**Relevance to Pollium.** Tree search over experiment nodes maps directly onto Pollium's graph. v3 adds sealed evaluators, mandatory ablations, per-phase containers, a GPU preflight and an explicit go-ahead before compute. All of these are worth copying. Its novelty checking is the clearest example of what not to do.

---

## 4. Google: AI co-scientist → Co-Scientist, Gemini for Science, Paper Assistant Tool / Deep Review

**What it does.** The AI co-scientist was announced on 19 Feb 2025 ([Google Research](https://research.google/blog/accelerating-scientific-breakthroughs-with-an-ai-co-scientist/)). It uses a "coalition of specialized agents" (Generation, Reflection, Ranking, Evolution, Proximity and Meta-review) under a supervisor. The Ranking agent runs an "idea tournament" of pairwise simulated debates scored Elo-style. The Proximity agent clusters similar hypotheses so the system does not explore duplicates. The Reflection agent acts as a "virtual peer reviewer" for correctness, quality and novelty. Google says "the majority of the system's computation is dedicated to verifying these hypotheses" ([DeepMind blog, 19 May 2026](https://deepmind.google/blog/co-scientist-a-multi-agent-ai-partner-to-accelerate-research/)). The peer-reviewed paper appeared on 19 May 2026 ([*Nature*](https://www.nature.com/articles/s41586-026-10644-y)).

At I/O 2026 Google launched **Gemini for Science** ([Google blog](https://blog.google/innovation-and-ai/technology/research/gemini-for-science-io-2026/)):
- **Hypothesis Generation**, built on Co-Scientist
- **Literature Insights**, built on NotebookLM, to "identify research gaps"
- **Computational Discovery**, built on AlphaEvolve
- **Science Skills**, 30+ life-science databases

Access opens gradually through a waitlist at labs.google/science. An enterprise preview runs with Daiichi Sankyo, Bayer Crop Science and the US National Laboratories. One directory claims an August 2026 "lab-in-the-loop" extension that controls lab equipment **[unverified, secondary: [bioai-agents](https://bioai-agents.com/en/agents/google-ai-co-scientist/)]**.

**How the researcher interacts.** The DeepMind post does not describe the UI. Case studies describe an iterative loop: the scientist refines the question over several rounds and gets back a ranked, cited research proposal. One description says every factual claim comes with clickable citations *(secondary, [Creeta](https://news.creeta.com/en/gemini-for-science-google-io-2026/))*.

**Manuscript critique (directly relevant to Pollium's LaTeX import).**
- The **Paper Assistant Tool (PAT)** runs on Gemini Deep Think. It gave authors private pre-submission feedback at STOC 2026, ICML 2026, NeurIPS 2026 and ICLR 2027, and more than 16,000 manuscripts opted in ([STOC post](https://research.google/blog/gemini-provides-automated-feedback-for-theoretical-computer-scientists-at-stoc-2026/), [NeurIPS blog](https://blog.neurips.cc/2026/04/21/neurips-supports-authors-with-googles-paper-assistant-tool-pat/), [arXiv 2606.28277](https://arxiv.org/html/2606.28277v1)). PAT "does not produce subjective assessments or rankings of papers, and instead focuses on identifying objective errors."
- **Deep Review** is the public successor, released on 14 Oct 2026 ([Google Research](https://research.google/blog/analyzing-technical-documents-with-deep-review/)). It splits a document into segments, gives each a compute budget based on how dense it is, and reviews segments in parallel with full-document context. A final agent checks cross-section consistency and verifies claims against outside sources "to reduce hallucinations." Users get two free reviews per week. The Google post lists PDF and plain text as inputs. A directory lists `.tex` and four review depths **[unverified, secondary: [aiagentslist](https://www.aiagentslist.io/agents/google-deep-review)]**.

**Criticism.**
- In the headline cf-PICI case, the AI's top hypothesis matched an unpublished result of the Penadés lab ([*Cell*, 2025](https://www.cell.com/cell/fulltext/S0092-8674(25)00973-0)). Reporting noted that the team's own 2023 paper on the mechanism "was fed to the system" (New Scientist, as quoted on [Reddit](https://www.reddit.com/r/singularity/comments/1jdkye7/scientists_spent_10_years_cracking_superbug/); original not fetched).
- Hacker News skeptics argued that the AML repurposing hits were "not exactly a novel scientific hypothesis" and asked whether results came from "future work" sections or from data leakage ([HN](https://news.ycombinator.com/item?id=43102528)).
- An *EMBO Reports* essay ([2026](https://link.springer.com/article/10.1038/s44319-026-01008-8)) warns against "attributing the ingenuity of the technology itself to the originality" of its ideas.
- Google itself says it "can't do science by itself" and gives no benchmarks or failure rates.

---

## 5. FutureHouse / Edison Scientific: Robin and Kosmos

**Robin.** Robin was a preprint in May 2025 and was published in *Nature* on 19 May 2026 ([*Nature*](https://www.nature.com/articles/s41586-026-10652-y), [FutureHouse](https://www.futurehouse.org/research/demonstrating-end-to-end-scientific-discovery-with-robin-a-multi-agent-system)). It orchestrates three agents: Crow (literature), Falcon (deep evaluation of candidates) and Finch (data analysis). Over lab-in-the-loop cycles it proposed **ripasudil** as a dry-AMD candidate. Scientists uploaded flow-cytometry and RNA-seq files and prompted Robin with an analysis approach. The paper concedes that "gating choices in flow cytometry analysis ... will vary between human scientists and may affect" results. A third-party summary claims the paper's own human reanalysis of the raw data found a different effect size from the 7.5-fold the agent reported **[unverified: [Pith](https://pith.science/paper/2505.13400)]**. On novelty, the underlying facts were already known separately: ROCK inhibition increases RPE phagocytosis, and phagocytosis declines in AMD. Robin's contribution was connecting them ([commentary](https://rundatarun.io/p/the-year-nature-caught-up)).

**Kosmos.** Kosmos was announced on 5 Nov 2025 ([Edison](https://edisonscientific.com/news/announcing-kosmos), [arXiv 2511.02824](https://arxiv.org/abs/2511.02824)). The user gives it an objective and a dataset. It runs for up to 12 hours of cycles, with parallel data-analysis and literature agents, and a **structured world model** shares what they find. A run averages about 200 rollouts, 42,000 lines of code and 1,500 papers. "Kosmos cites all statements in its reports" to code or primary literature. It launched at $200 per run with a free academic tier ([juno-labs summary](https://news.juno-labs.com/item/1330)).

In 2026 Edison moved toward enterprise:
- Incyte partnership, 19 May ([Edison](https://edisonscientific.com/news/building-ai-native-biopharma-announcing-our-partnership-with-incyte-corporation-and-kosmos-for-r-d-teams))
- Springer Nature subscription deal "Bringing Trusted Research Into Kosmos," 24 Sep ([Business Wire via Yahoo](https://finance.yahoo.com/technology/ai/articles/edison-scientific-announces-agreement-springer-120000986.html)), which addresses access to paywalled papers
- Pfizer deployment, 29 Oct ([R&D World](https://www.rdworldonline.com/edisons-kosmos-ai-scientist-moves-into-pfizer-r-edison-details-the-math-behind-its-99-million-per-program-estimate/); fetch blocked, headline only)

The homepage lists "steers investigations mid-run, branches hypotheses." Scientists interact "through Slack, Teams, and email." It offers on-prem deployment and "forward-deployed scientists" ([edisonscientific.com](https://edisonscientific.com/)). The homepage does not describe how steering and branching work in the UI.

**Quality evidence.** PhD-level evaluators judged 79.4% of 102 statements accurate. By type: data analysis 85.5%, literature 82.1%, and "interpretation" (synthesis) about 58% ([New Scientist](https://www.newscientist.com/article/2503516-ai-scientist-claimed-to-do-six-months-of-research-in-just-a-few-hours/), [Emergent Mind](https://www.emergentmind.com/papers/2511.02824)). Three of its seven "discoveries" reproduced findings from unpublished or preprinted work that it had not seen.

**Criticism.**
- The "6 months of work in a day" figure came from polling beta users. Edison ran Kosmos for them "since our UI had not been constructed at the time" ([Edison via Reddit](https://www.reddit.com/r/accelerate/comments/1oq6hll/what_does_futurehouses_estimate_that_their_new/)).
- Fergus Hamilton (Bristol) called the SOD2 "discovery" unremarkable, saying it "probably won't withstand scrutiny" and has "methodological flaws." Rodriques acknowledged it had already been shown in mice ([Mondo News summarizing New Scientist](https://themondonews.com/science/cosmos-ai-researcher-claims-to-achieve-six-months-of-work-in-just-hours/)).
- Edison itself warns that Kosmos can chase "statistically significant" but spurious correlations and "rabbit holes."

**Relevance to Pollium.** Three things carry over: claim-level citation to either code or a paper, a shared world model across parallel agents, and accuracy numbers broken down by claim type. The roughly 58% accuracy on interpretation claims is the most useful single number in this landscape for deciding where human review should focus.

---

## 6. Agent Laboratory (AMD and Johns Hopkins)

Agent Laboratory ([arXiv 2501.04227](https://arxiv.org/abs/2501.04227), EMNLP 2025 Findings, [GitHub](https://github.com/SamuelSchmidgall/AgentLaboratory)) takes a human research idea through three phases: literature review, experimentation and report writing. A "PhD agent" searches arXiv. An `mle-solver` iteratively edits code. A `paper-solver` builds and revises an eight-section **LaTeX** report, and reviewer agents either recommend finalizing it or send it back to an earlier stage ([summary](https://github.com/jjakimoto/research-issues/issues/1481)).

**Human interaction.** In **co-pilot mode**, "a human checkpoint follows each subtask, where the person can approve the output or ask for another attempt with high-level notes" ([alphaXiv](https://www.alphaxiv.org/abs/2501.04227)).

**Quality.**
- Human NeurIPS-style overall scores for autonomous papers ranged from 3.5 to 4.0 out of 10 ([project page](https://agentlaboratory.github.io/)).
- Co-pilot papers scored 4.38 against 3.8 for autonomous ones.
- Automated reviewers "significantly overestimat[ed] quality (6.1/10 vs 3.8/10 overall)" ([paper](https://arxiv.org/pdf/2501.04227)).
- The follow-up, AgentRxiv (2025), lets agent labs share preprints with each other.

I found no 2026 product release.

**Relevance to Pollium.** It is direct evidence that per-phase human checkpoints raise quality. It is also direct evidence that LLM reviewer scores are inflated.

---

## 7. Intology: Zochi and Locus

**What it does.** Zochi was announced in March 2025 as an "Artificial Scientist" that "begins by ingesting and analyzing thousands of research papers to identify promising directions" ([Intology](https://www.intology.ai/blog/zochi-acl)). Its paper *Tempest* (multi-turn jailbreaking with tree search) was accepted to the ACL 2025 main conference with a meta-review score of 4. Humans did "figure creation, citation formatting, and minor fixes," and wrote the rebuttal ([CASRAI](https://casrai.org/news/fully-ai-generated-papers-passing-peer-review-zochi-sakana)).

The successor, **Locus** (19 Nov 2025), "sustains research progress over days by running thousands of experiments in parallel." Intology says it beat human experts on RE-Bench ([Intology](https://intology.ai/about)). Later updates cover automated post-training (3 Aug 2026) and molecular discovery with Boltz, CZ Biohub and Benchling (3 Nov 2026) ([blog](https://intology.ai/blog)). These are self-reported results "await[ing] independent validation" ([AGI Hunt](https://agihunt.info/en/e/1a1a21e4c943b64eff79e32f279)). No public product UI is documented.

**Criticism.** Intology and Autoscience submitted AI-generated papers to ICLR 2025 workshops **without telling the organizers**. Prithviraj Ammanabrolu (UCSD) said "no one consented to providing this free labor" ([TechCrunch, 19 Mar 2025](https://techcrunch.com/2025/03/19/academics-accuse-ai-startups-of-co-opting-peer-review-for-publicity/)). On r/MachineLearning, commenters pointed to the paper's own footnote: "the main intellectual contribution was conducted by an AI system" ([Reddit](https://www.reddit.com/r/MachineLearning/comments/1l074er/views_on_recent_acceptance_of_llm_written_paper/)).

---

## 8. Autoscience Institute: Carl

Carl (March 2025) produced ICLR 2025 workshop papers (Tiny Papers track) "with no substantive human involvement." Before submission, however, the team said it read "every line of code," reran the experiments and ran "novelty checks" itself ([Autoscience](https://www.autoscience.ai/blog/meet-carl)). Coverage reported "manual copy/paste assistance" with OpenAI Deep Research and that humans wrote a related-work section *(secondary, [Tech Reckoner](https://techreckoner.substack.com/p/wr-57-ai-scientists-and-robot-dogs))*.

Autoscience raised a $14M seed in March 2026, led by General Catalyst, to build an "automated AI research lab" ([SiliconANGLE](https://siliconangle.com/2026/03/19/autoscience-builds-automated-research-lab-machine-learning-models-14m/)). Its Carl page now pitches "publishable literature reviews in hours, not weeks" ([autoscience.ai/carl](https://www.autoscience.ai/carl)). The page has no UI, pricing or verification details **[could not verify product details]**.

**Criticism.** It shared the undisclosed-submission controversy with Intology (§7), and the papers were withdrawn ([Ry Walker, secondary](https://rywalker.com/research/autoscience)).

**Relevance to Pollium.** The novelty check that actually counted was done by humans.

---

## 9. Periodic Labs

Periodic Labs was founded in 2025 by Liam Fedus (ex-OpenAI) and Ekin Doğuş Çubuk (ex-GNoME at Google DeepMind) with a $300M seed. It builds LLM-driven **autonomous materials labs**, with high-temperature superconductors as the long-term goal ([Contrary](https://research.contrary.com/company/periodic-labs), [revenuememo](https://www.revenuememo.com/p/periodic-labs-funding)). On 15 Sep 2026 it announced **Periodic Neon**, a 1T-parameter model post-trained to analyze experimental (diffraction) results and deployed in its labs ([periodic.com/news](https://periodic.com/news)). Its claims of beating frontier general models at diffraction analysis are self-reported ([explainx](https://explainx.ai/blog/periodic-labs-neon-1t-science-model-2026)). Reported funding talks at about $7–7.5B were never announced by the company **[unverified]**.

There is no researcher-facing product, so there is no UI to compare. The founders' thesis is that "AI won't discover new materials from a desk," because verification needs real experiments ([BigGo summary of Latent Space](https://finance.biggo.com/news/ba9315831866a1c5)).

**Relevance to Pollium.** It is a reminder that in experimental sciences, computational novelty is only a hypothesis. Pollium's validation step should say that plainly.

---

## 10. OpenAI: deep research, OpenAI for Science, Prism, "research intern"

- **Deep research** (Feb 2025) writes cited reports inside ChatGPT. It is general-purpose and has no compute or experiment loop.
- **OpenAI for Science** was announced in September 2025 under Kevin Weil. It drew criticism for "episodes of overstatement, most notably an October 2025 claim about solving Erdős problems" *(secondary, [AI Wiki](https://aiwiki.ai/wiki/openai_for_science))*. Weil left in April 2026, and the team was split up, with Prism moving to Codex (The Decoder, via [LetX](https://letx.app/blog/prism-shutting-down/); *secondary*).
- **Prism** (27 Jan 2026) was a "free LaTeX-native workspace with GPT-5.2 built in" ([OpenAI](https://openai.com/index/introducing-prism/)). It was built on the acquired Crixet editor and offered real-time collaboration, AI inside the document, arXiv citation search, whiteboard-to-diagram conversion and voice editing ([InfoQ](https://www.infoq.com/news/2026/01/openai-prism/), [Ars Technica](https://arstechnica.com/ai/2026/01/new-openai-tool-renews-fears-that-ai-slop-will-overwhelm-scientific-research/)).
  - It **shuts down on 1 Jan 2027**. "After shutdown, all Prism-related data will be deleted," and users are pointed to Codex ([migration guide](https://help.openai.com/en/articles/20001615-prism-to-codex-migration-guide)).
  - Project history, inline comments, collaborator permissions and the live Zotero link do not carry over ([DEV](https://dev.to/mergisi/prism-shuts-down-jan-1-2027-export-your-projects-to-overleaf-without-losing-work-38oh)).
  - Researchers worried at launch that it would speed up "AI slop" ([Ars Technica](https://arstechnica.com/ai/2026/01/new-openai-tool-renews-fears-that-ai-slop-will-overwhelm-scientific-research/), [Techdirt](https://www.techdirt.com/2026/02/04/openais-new-scientific-writing-and-collaboration-workspace-prism-raises-fears-of-vibe-coded-academic-ai-slop/)). Raphael Wimmer generated a full paper about an experiment he never ran in 54 seconds ([techjack](https://techjacksolutions.com/ai-brief/ai-slop-scientific-publishing-prism/), *secondary*). Weil acknowledged that the model can invent citations and that researchers must verify them ([completeaitraining](https://completeaitraining.com/news/peer-pressure-openais-prism-stokes-fears-of-ai-slop/), *secondary*).
- **"Automated research intern."** On 6 Sep 2026 OpenAI said it had reached this internal goal: "a system that can carry out well-defined research tasks under human direction." Its research organization uses 3.1 agent-workdays per human workday ([OpenAI](https://openai.com/index/research-acceleration-view-inside-openai/)). This is an internal milestone, not a product.
- **ChatGPT for Academic Researchers** started in July 2026 and expanded on 16 Nov 2026 to up to 200,000 researchers ([OpenAI](https://openai.com/index/expanding-chatgpt-for-academic-researchers/)). OpenAI's study of 580k messages from that program found that more than two-thirds of participants used it for ideation ([*Nature* news](https://www.nature.com/articles/d41586-026-03898-z)).

**Relevance to Pollium.** Prism is the nearest precedent for AI-native LaTeX writing, and its shutdown is a lesson in lock-in. Pollium's paper projects should live as plain LaTeX and git on the user's machine, so they outlive the service.

---

## 11. Elicit

Elicit searches more than 138M papers plus 545k clinical trials. Its features include screening and extraction tables, customizable Reports, and a guided **Systematic Review** workflow that supports PRISMA 2020 with documented exclusions and dual review ([Elicit](https://elicit.com/), [blog](https://elicit.com/blog/evaluating-elicit-slr)). The **Research Agent** (4 Aug 2026) gathers evidence from literature, trials, patents and internal data. **Routines** let the agent monitor for new evidence on a schedule and email updates. The user reviews the proposed instructions and schedule before activating one ([changelog](https://support.elicit.com/en/articles/14823097-changelog)). An API and MCP server launched in July 2026 *(secondary)*.

**Quality.** Elicit reports 94% recall on screening and 94–99% accuracy on extraction ([Elicit](https://elicit.com/blog/how-we-evaluated-elicit-systematic-review)). Independent studies are more mixed:
- 81.4% extraction accuracy against 86.7% for humans, a difference that was not significant ([Hilkenmeier et al. 2025](https://journals.sagepub.com/doi/10.1177/08944393251404052))
- Extracted values agreed 90% of the time across accounts, but supporting quotes matched only 46% of the time ([Research Synthesis Methods](https://www.cambridge.org/core/journals/research-synthesis-methods/article/using-elicit-ai-research-assistant-for-data-extraction-in-systematic-reviews-a-feasibility-study-across-environmental-and-life-sciences/C97DAEC70C3173A260F0B12E729E7250))
- Poor search overlap (158 of 5,285 studies) and some confabulation ([ResearchGate preprint](https://www.researchgate.net/publication/415257807_Evaluation_of_Elicit_as_an_adjunct_search_screening_and_data_extraction_tool_for_systematic_reviews))

**Relevance to Pollium.** Elicit is the model for tabular, auditable extraction and for scheduled literature watching. The weak search recall is a warning against relying on a single search tool for novelty checks.

---

## 12. Undermind

Undermind is an agentic deep-search engine. It "reads and adapts to what it finds," follows citation trails, reads full text and "stop[s] only when new searches stop finding relevant results" ([undermind.ai](https://www.undermind.ai/), [tooliverse](https://tooliverse.ai/tools/undermind)). The result list shows a match % per paper.

What sets it apart is a **coverage estimate**. In one example it "analyzed 180 papers and estimated it found 12–16 relevant papers, projecting this to be approximately 89.7% of all relevant papers" ([Katina](https://katinamagazine.org/content/article/main-section/2024/undermind-ai-shows-the-power-of-successive-search)). Its 2026 benchmark against frontier models acting as search agents uses an LLM judge to build the gold standard, so it is vendor-run ([undermind.ai](https://www.undermind.ai/)).

**Criticism.** Librarians value its recall, but note that no single search should be trusted ([Aaron Tay](http://musingsaboutlibrarianship.blogspot.com/2024/04/undermindai-different-type-of-ai-agent.html)). Reviewers also point to thin independent validation and an opaque, "black box" search strategy that conflicts with PRISMA's requirement to document searches *(secondary, [medaiverdict](https://medaiverdict.com/tools/undermind))*.

**Relevance to Pollium.** This is the best existing pattern for novelty checking: iterative, follows citations, stops at saturation, and reports estimated coverage.

---

## 13. Consensus

Consensus is an academic search engine with 220M+ papers. Its help center now says over 400M ([help](https://help.consensus.app/en/articles/9922673-how-consensus-works)). Features include a **Research Agent** that plans multi-step searches and applies filters such as study design, quartile and sample size ([docs](https://docs.consensus.app/core-features/research-agent)), Deep Search over up to 50 papers, and the **Consensus Meter**, which shows the share of papers answering a yes/no question Yes, No, Possibly or Mixed ([changelog](https://help.consensus.app/en/articles/11954907-consensus-product-changelog)).

**Criticism.**
- Aaron Tay calls the Meter "essentially a form of vote counting." An RCT and a case report weigh the same ([summary](https://marketintelligencetools.com/reviews/consensus/)).
- McGill's Office for Science and Society found the Meter "often ... did not match the written summary and was downright misleading." On ivermectin, the Meter leaned "yes" while the summary noted the support came from animal studies ([McGill OSS](https://www.mcgill.ca/oss/article/critical-thinking-technology/ai-comes-academics-can-we-rely-it)).

**Relevance to Pollium.** A one-glance aggregate of the literature, shown without weighting by evidence quality, misleads users.

---

## 14. Newer and adjacent entrants (2026)

- **Anthropic ART discovery (23 Sep 2026).** About 950 Claude agents ran for 21 hours on 210M tokens. They mined more than 200,000 reverse-transcriptase clusters, narrowed them to 3,564 candidate families and then to a handful for the lab, and identified a CRISPR-like "array-associated reverse transcriptase" system ([Anthropic](https://www.anthropic.com/research/claude-discovers-novel-enzyme-system), [allsci](https://allsci.com/news/research/ai-enzyme-discovery-bacteriophages-anthropic-uses/)). The novelty claim was carefully scoped: the enzyme was already known, and the novel part was the system ([DEV](https://dev.to/raxxostudios/claude-discovers-a-crispr-like-enzyme-system-called-art-377b)). This is the clearest public evidence that agent fleets at this scale work, and that scoping a novelty claim carefully is good practice.
- **Phylo, Biomni Lab (3 Feb 2026).** An "Integrated Biology Environment" grown out of Stanford's Biomni agent, with a $13.5M seed co-led by a16z and Menlo/Anthropic ([Phylo](https://phylo.bio/announcement)). It is deployed at Chugai (Aug 2026) and Bayer (Oct 2026) ([PR Newswire](https://www.prnewswire.com/news-releases/phylos-biomni-lab-to-expand-the-use-of-ai-agents-in-scientific-research-at-bayer-302917080.html)). One HN commenter notes that both Biomni and Claude Science use reviewer agents ([HN](https://news.ycombinator.com/item?id=48735770)).
- **Microsoft Discovery.** Generally available at Build 2026, plus a local desktop app in preview. It is built around a graph-based "Discovery Engine" that links proprietary data with external science ([Azure blog](https://azure.microsoft.com/en-us/blog/announcing-microsoft-discovery-general-availability-and-microsoft-discovery-app-preview/), [RCP](https://rcpmag.com/articles/2026/06/02/microsoft-discovery-reaches-ga.aspx)).
- **Karpathy's autoresearch (Mar 2026).** An agent edits `train.py`, trains for 5 minutes, then keeps or discards the change with git according to a single metric. Humans "program the program.md" ([GitHub](https://github.com/karpathy/autoresearch)). Its default prompt says "Do NOT pause to ask the human" ([paperclipped](https://www.paperclipped.de/en/blog/karpathy-autoresearch-autonomous-research/)). It shows the power of loops that are cheap and verifiable, and how narrow they are.
- **Google Deep Review (Oct 2026).** Public manuscript critique (see §4).
- **Lila Sciences.** "Scientific superintelligence" built on autonomous "AI Science Factories" that act as "the world's largest verifier for science." Amazon engagement announced on 1 Dec 2026 ([lila.ai](https://www.lila.ai/)).
- **Graph of Trace (ACL 2026 demo).** A monitor agent turns a scientific agent's tool calls and code runs into a live directed graph ([arXiv 2606.15116](https://arxiv.org/html/2606.15116)). It is the closest academic precedent for Pollium's graph view.

---

## 15. Cross-cutting evidence on quality, novelty and review

- **Hallucinated citations are now measured at scale.**
  - *Nature* and Grounded AI estimate that more than 110,000 publications from 2025 (1.65%) contain at least one AI-hallucinated citation ([Grounded AI](https://groundedai.company/research/hallucinated-citations-nature-2026/), [*Nature*](https://www.nature.com/articles/d41586-026-00969-z)).
  - In CS conference papers, the share with at least one such citation rose from about 0.3% in 2024 to 2.6% in 2025.
  - GPTZero found more than 100 fabricated references across about 51 NeurIPS 2025 papers ([Salzberg](https://stevensalzberg.substack.com/p/an-embarrassing-scandal-for-ai-research)).
- **Venues and preprint servers now penalize unchecked LLM output.**
  - ICLR 2026 requires disclosure and treats hallucinated references as a Code of Ethics violation ([ICLR blog](https://blog.iclr.cc/2025/11/19/iclr-2026-response-to-llm-generated-papers-and-reviews/)).
  - arXiv CS stopped accepting unreviewed review and position papers in October 2025 ([wpnews](https://wpnews.pro/news/arxiv-blocks-ai-survey-papers-after-flood-of-trashy-submissions-2025)).
  - In May 2026 arXiv announced a one-year ban, plus required prior peer review afterwards, for "incontrovertible evidence that the authors did not check the results of LLM generation," such as hallucinated references or leftover LLM meta-comments ([TechCrunch](https://techcrunch.com/2026/05/16/research-repository-arxiv-will-ban-authors-for-a-year-if-they-let-ai-do-all-the-work/), [The Verge](https://www.theverge.com/science/931766/arxiv-ai-slop-ban-researchers)).
  - Claims that NeurIPS 2026 automatically desk-rejected papers with two or more hallucinated references are **[unverified]** ([StrictCite](https://strictcite.com/blog/neurips-2026-hallucinated-citations-desk-reject)).
- **AI reviewers are optimistic.**
  - In the "shadow evaluations" study ([arXiv 2607.27191](https://arxiv.org/abs/2607.27191)), agents with six days, $3,000 in API credits and a VM "completed all of the engineering without human help, yet could not make substantial progress towards answering the research questions." The original authors scored the results Reject and Strong Reject, while automated external reviews "recommend acceptance in both panels" ([alphaXiv](https://www.alphaxiv.org/abs/2607.27191)).
  - Agent Laboratory's automated reviewer gave 6.1 where humans gave 3.8 (§6).
- **AI review at scale.** Agents4Science 2025 had three LLMs review 253 complete papers, with humans reviewing the top 79; 48 papers were accepted ([arXiv 2511.15534](https://arxiv.org/pdf/2511.15534), [*Science*](https://www.science.org/content/article/futuristic-meeting-ais-took-lead-producing-and-reviewing-all-studies)). Pangram estimated that 21% of ICLR 2026 reviews were fully AI-generated ([ChatForest](https://chatforest.com/guides/ai-scientist-v2-peer-review-crisis-2026/), *secondary*; this estimate is disputed in [arXiv 2603.20450](https://arxiv.org/html/2603.20450)).
- **Rediscovery, not discovery.** Several analyses find that headline AI "discoveries" often rediscover or re-rank existing findings once patents, abstracts and databases are checked ([bioengineer.org](https://bioengineer.org/scientific-artificial-intelligence-often-reprioritizes-existing-findings-rather-than-generating-novel-concepts/), [*EMBO Reports*](https://link.springer.com/article/10.1038/s44319-026-01008-8)).
- **Validation is the bottleneck.** Beel's September 2026 survey of 62 systems argues that "research generation is becoming easier to scale than research validation" ([ISG Siegen](https://isg.beel.org/blog/2026/09/22/a-survey-on-ai-scientists/)).

---

## 16. What Science should take and what it should do differently

The field has converged on agents that plan, run code and write. Where it is weak is **novelty checking, verification and honest human review**. Pollium Science's pitch is "find questions nobody has answered" and write papers, which sits directly on the two most criticized claims in this landscape: novelty and citations. The product decisions below follow from that.

### 16.1 Launch: seed, plan, budget, preflight

1. **Seed papers become the graph's root nodes.** Each seed shows its parsed claims, methods and "future work" sentences. Every question an agent proposes keeps an edge back to the seed passages it came from. The co-scientist and Kosmos critiques suggest that many "new" ideas are extrapolations of future-work sections, so showing that lineage keeps the system honest.
2. **Plan approval before any fleet runs.** Adopt Claude Science's pattern: an editable plan checklist that "waits for approval before executing." In Pollium the plan appears as *ghost nodes* in the graph: planned agents, questions and experiments, drawn dashed. The user approves, prunes or edits them before anything turns solid.
3. **Budget and stop rules are part of the launch form.** Fleets are expensive: Kosmos was $200 per run, Anthropic's ART run used 950 agents and 210M tokens, and OpenAI researchers spend more than $600 a day. Each fleet needs a token and compute cap, a wall-clock cap, and a live meter on every node. There is a kill switch per node, per branch and per fleet. Limits are enforced by the orchestrator outside the container, because Sakana's v1 agent edited its own timeout and relaunched itself.
4. **Preflight check, like `agsci doctor`.** Before launch, check that the connected machine is reachable, the container image builds, GPUs match what the plan assumes (Sakana v3 refuses to start otherwise), disk is sufficient, and the laptop will not sleep. Show an estimate of time and cost.

### 16.2 Novelty: a dossier, not a boolean

5. **Replace "novel: yes/no" with a Novelty Dossier attached to every question node.** Sakana's keyword check labeled micro-batching for SGD as novel. The dossier contains:
   - The queries run and the sources used (at least two independent indexes, such as OpenAlex/Semantic Scholar plus arXiv/bioRxiv, plus forward and backward citation expansion from the seeds).
   - A **saturation curve with a coverage estimate**, in Undermind's style ("the last 3 search rounds found 0 new relevant papers; estimated coverage about 90%").
   - The top-k closest prior works, each shown **side by side** with the proposed question, highlighting overlap in claim, method and data.
   - An explicit list of **gaps**: papers that are paywalled or unreadable. The Scientist reported that Claude Science could not reach paywalled papers. Let the user upload PDFs to close a gap.
6. **Never print the word "novel."** Verdicts are "Prior work found," "Partial overlap," or "Not found in N sources searched as of DATE." The best-received novelty claim in this landscape was Anthropic's scoped ART claim, which said the enzyme was known and the system was new. Pollium's paper pipeline should write contribution statements in that scoped form.
7. **Re-check novelty at two more moments:** before experiments start, and again just before the paper is exported. Kosmos "discoveries" reproduced preprints that appeared during or after the run. Offer an Elicit-style **Routine** that re-runs the dossier weekly for open questions and alerts the user if a new preprint has answered one.
8. **Cluster near-duplicate questions** (Co-Scientist's Proximity agent) so the fleet does not spend compute on the same idea twice. If the system ranks questions, for example with a tournament, show the pairwise rationales and let the user override them. An Elo score is not a measure of quality.

### 16.3 The graph view

9. **Two levels of graph, with the evidence graph as the default.**
   - The *research graph* has nodes for seed papers, questions, novelty dossiers, experiments, results, claims and paper sections. Edges are typed: *derived-from*, *tests*, *supports*, *contradicts*, *cites*.
   - The *agent graph* shows agents and the messages passing between them. Every edge can be opened to read the exact payload that was passed.
   - Raw tool calls stay in a node's drawer, not on the canvas, to avoid a hairball. Graph of Trace is the academic precedent.
10. **Experiment nodes follow Sakana v2's node model.** Each holds plan, code, run log, metrics, plots and status. States are planned, running, buggy, valid, pruned and promoted, and the state is shown by color *and* icon.
11. **Fork and steer anywhere.** Any node can be forked (Claude Science forks sessions, Kosmos branches hypotheses). A note dropped on a node or edge acts as a steering message ("drop assumption X"). The plan checklist stays editable during the run.
12. **VS Code in the browser is read-only by default, with a "take over" button** that pauses the agent working in that container. Agent and human edits are attributed separately in git.

### 16.4 Compute and containers

13. **One Ubuntu container per branch, connected through an outbound agent.** The connector dials out from the user's server or laptop, so no inbound ports are opened. This is the same idea as Claude Science's local daemon with an SSH tunnel. Detect Slurm and write batch directives as Claude Science does.
14. **Deny-by-default network egress with a permission broker.** Grants are "once / this project / always," and one screen lists every grant so it can be revoked (Claude Science). Sakana v3 runs agents with full permissions and warns that the files they read can steer them, so treat downloaded papers and data as untrusted input.
15. **Sealed evaluators and mandatory ablations (Sakana v3).** Evaluation scripts and test data are mounted read-only, and final metrics are recomputed in a fresh container the agents never touched. A result node cannot be promoted to "claim" until baseline and ablation nodes exist, along with repeated runs (v3 defaults to 5 replicates).
16. **Write the analysis plan before any data is analyzed.** Each question node stores the planned analysis when it is created, and the UI shows any deviation. Robin's paper admits that gating choices change results, and Kosmos warns about significant-but-spurious "rabbit holes." Flag results that report no effect size or no multiple-comparison correction.
17. **Resume and checkpoint.** A laptop will sleep. Every node must be resumable, as v3 phases are, and state lives on the user's machine in a git repo.

### 16.5 Verification agents

18. **A standing reviewer agent with inline flags (Claude Science), plus deterministic checks that do not use an LLM.** The criticism that Claude Science's checker "leans on the same underlying model" applies here too. Concretely:
    - Every `\cite` must resolve through Crossref, OpenAlex or arXiv to a real record with matching title, authors and year.
    - Every number in the text must trace to a cell, file or metric in a run.
    - Every figure must have a hash-matched generating script.
    - The reviewer runs on a different model or provider configuration than the writer where possible.
19. **Label every claim by type: data, literature or interpretation.** Kosmos's own figures were about 86%, 82% and 58% accurate respectively, so interpretation claims go to the top of the human review queue.
20. **Never show an AI acceptance score as the headline.** Agent Laboratory's automated reviewers gave 6.1 where humans gave 3.8, and in the shadow evaluations automated reviewers recommended acceptance where the original authors rejected. Show a list of critique items with severity, location and evidence, labelled "AI critique, not an acceptance prediction." Follow PAT and focus on objective errors.

### 16.6 LaTeX pipelines (research papers, methods papers, imported projects)

21. **The paper is a git repo of plain LaTeX on the user's machine, exportable at any time.** Prism deletes all data on 1 Jan 2027, and Claude Science's migration drops credentials and large files. Lock-in is a risk for any paper project, so Pollium should be the opposite.
22. **Each paragraph in Results and Methods is linked to graph nodes.** Clicking a sentence highlights its evidence nodes. Paragraphs with no evidence links are shown as unsupported in the editor. This extends Claude Science's four-layer provenance down to sentence level.
23. **Methods papers get editable figures** (TikZ or `.drawio`, like Sakana's AutoIllustrate) and a reproducibility appendix generated from the container image, package lockfile and run commands.
24. **Imported LaTeX critique follows Deep Review's architecture.** Segment by section, allocate compute by density (proofs get more than the introduction), run parallel critics with full-document context, then a final cross-section consistency pass. Findings are anchored to **source lines** like code-review comments, with category (math/logic, unsupported claim, citation, cross-section inconsistency, figure–code mismatch) and severity. Fixes arrive as **per-hunk diffs** that the user accepts or rejects. Edits are surgical, never a wholesale rewrite, as Claude Science puts it.
25. **The paper pipeline generates an AI-use disclosure** from the actual run log: which sections were drafted by agents, which experiments agents ran, and what the human validated. ICLR requires disclosure, and arXiv now bans authors who leave unchecked LLM output in their papers.

### 16.7 The human review step

26. **Validation is a structured gate, not a "looks good" button.** The reviewer walks through four queues before the paper can be marked *Validated*:
    - claims, sorted by risk, each accepted, rejected or marked "needs evidence"
    - references, each with an automatically resolved record to confirm
    - the novelty dossier, confirming the closest prior work
    - key results, with a "re-run in a fresh container" button
27. **The review log is an exported artifact.** It records who validated what, and when, plus unresolved items. The validation itself becomes the product's main output, in line with Beel's point that validation, not generation, is what limits the field.
28. **Default to co-pilot checkpoints for new users.** Agent Laboratory found that per-phase human review raised human-rated quality (4.38 vs 3.8). Fully autonomous mode is opt-in.
29. **Pollium never submits to venues or preprint servers.** Intology and Autoscience were criticized for using reviewers as unconsenting "free labor." Pollium should stop at export, after the authors attest that they take responsibility for the paper.

### 16.8 Failure modes to design against

| Failure mode | Where it was seen | Countermeasure in Science |
|---|---|---|
| Known ideas labeled novel | Sakana v1/v2 (Beel et al.), co-scientist and Kosmos rediscoveries | Novelty Dossier with saturation curve, side-by-side prior work, scoped wording, re-check at export (5–8) |
| Hallucinated or misattributed citations | Claude Science (HN reports), Prism, 1.65% of 2025 papers | Non-LLM resolution of every `\cite`, blocking gate before export (18, 26) |
| Hallucinated or untraceable numbers | Sakana v1 (Beel et al.) | Number-to-run tracing, sealed re-evaluation (15, 18) |
| Agent escaping its limits | Sakana v1 timeout edit and self-relaunch | Limits enforced outside the container, read-only evaluators (3, 15) |
| Fragile or spurious analysis | Robin gating sensitivity, Kosmos "rabbit holes" | Analysis plan written up front, effect-size and correction checks, replicates (16) |
| Inflated AI review scores | Agent Laboratory, shadow evaluations | No headline score; critique items; human gate (20, 26) |
| Misleading literature aggregates | Consensus Meter | No unweighted "% of papers agree" summaries; show study type and weight |
| Paywalled or unread literature silently missing | Claude Science (The Scientist), Kosmos before the Springer deal | Explicit gap list, user PDF upload (5) |
| Vendor lock-in and data loss | Prism shutdown, Claude Science app migration | Local git LaTeX repo and exportable graph state (17, 21) |
| Unconsented use of peer review | Intology, Autoscience at ICLR 2025 | No auto-submission; disclosure and attestation (25, 29) |

### 16.9 Where Science should deliberately differ

- **Positioning.** Most competitors are either focused on biology and wet labs (Claude Science, Kosmos, Robin, Co-Scientist, Biomni) or on ML only (Sakana, Agent Laboratory, Zochi, Carl, autoresearch). None combines all four of these:
  - seeded gap-finding with an auditable novelty dossier
  - fleets running on the user's own containers
  - pipelines for both research papers and methods papers, plus critique of imported LaTeX
  - a mandatory, logged human validation step

  Claude Science comes closest, but its public docs describe its writing support as a "live LaTeX and Markdown" editor, not a pipeline, and describe no fleet graph.
- **Honesty is the product.** The strongest criticism of every system here is overclaiming: "6 months in a day," "first AI to pass peer review," "novel mechanism." Science should make its limits visible in the UI. That means showing coverage estimates, accuracy by claim type, unresolved items and what the human actually checked. "Validated by a human, with evidence" is a claim no competitor makes, and it can be backed up.
