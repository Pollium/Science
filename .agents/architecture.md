# Architecture

What Science is built from once it leaves the mockup. Nothing here exists yet except the web, the
contracts, the workspace image, the templates and `craft/`. Each decision below carries the failure it
is designed against; the evidence is in [../docs/landscape.md](../docs/landscape.md), section 16.

## The pieces

| Package | What it will be | Port |
|---|---|---|
| `packages/apps/api` (`@science/api`) | the only backend, on `@pollium/readable`: labs and members through Omni, pipelines, clusters, gateways, templates, reviews, the `/live` gateway the web watches, and `/workspaces/:id/*`, which tunnels to code-server | 4300 |
| `packages/apps/fleet` (`@science/fleet`) | the worker that runs the agents. One loop per agent, its state in Postgres, its jobs on BullMQ, its tool calls sent to the workspace through the runner | — |
| `packages/apps/runner` (`@science/runner`) | the daemon the connect command installs on a machine. It dials the api over a websocket, starts and stops workspaces, runs tool calls inside them, and enforces the limits | — |
| `packages/shared/contracts` | the wire types the three share; the web already reads its domain types from here | — |

## A pipeline

```
seed papers ──▶ survey ──▶ candidate questions ──▶ novelty dossier ──▶ [you approve one]
           ──▶ plan (ghost nodes) ──▶ environment ──▶ runs, baselines, ablations ──▶ analysis ──▶ figures
           ──▶ writing ──▶ critique (editor, reviewer 2, citations, prose_lint, figkit) ──▶ [you sign off] ──▶ export
```

A revision starts from an imported project instead of seed papers: read, critique, proposals as
per-hunk diffs anchored to source lines, apply the accepted ones, check, review. A methods paper
reproduces the published methods as baselines before it builds the new one.

- **The fleet is a graph, and the graph is the state.** Agents are nodes, messages are typed edges
  (finding, question, objection, hand-off, artifact). Planned agents and experiments are ghost nodes the
  researcher can prune before they run. Every message is stored whole, so any edge can be opened.
- **An orchestrator starts every pipeline.** It writes the plan as a task list, creates the agents the
  tasks need and hands the first ones out. From then on any agent may add, take, finish or drop a
  task, and the orchestrator creates more agents when the work outgrows the fleet.
- **Novelty is a dossier, never a yes.** Queries run, sources (at least two indexes plus citation
  expansion from the seeds and Brave through the gateway), a coverage estimate from how fast new
  relevant papers stop appearing, the closest prior work side by side, and the papers that could not be
  read. It is re-run before experiments start and again before export. The UI never prints "novel".
- **The researcher is asked at checkpoints.** Before compute is spent on a question, for figures the
  fleet is unsure of, and before a paper leaves. At any checkpoint the researcher can leave the choice
  to the agent that asked, which then reports what it chose. Fully autonomous is opt-in.

## Workspaces and clusters

- **One Ubuntu container per pipeline, from `deploy/workspace`.** The pipeline's directory is a git repo
  on the researcher's machine; agent and human commits are attributed apart. Agents have root through
  sudo and install what the plan needs; the environment agent pins every version in `env/lock.json`.
- **The runner dials out.** `curl -fsSL https://science.pollium.io/connect | sh -s -- <token>` on Linux
  and macOS, `$env:SCIENCE_TOKEN="<token>"; irm https://science.pollium.io/connect.ps1 | iex` on Windows.
  It installs as a systemd service, a launchd agent or a Windows service, and uses Docker, Podman,
  OrbStack or Colima, or Docker Desktop on WSL 2, installing one if there is none. On a shared cluster it
  submits each workspace as a Slurm job with Apptainer. The token works once and expires in 30 minutes.
- **Limits live outside the container.** Spend, GPU hours and wall clock are counted by the runner and
  the fleet, so no agent can raise its own budget or edit its own timeout. Network is closed except
  package mirrors, GitHub and the preprint servers; anything else is a grant the researcher can revoke.
- **Evaluation is sealed.** Evaluation scripts and test data are mounted read-only, and final numbers are
  recomputed in a fresh container the agents never touched. A result cannot become a claim until its
  baselines, ablations and replicates exist.
- **The editor is framed through the api.** The runner tunnels code-server to `/workspaces/:id/` on the
  api's origin, so the web frames it without mixed content and without exposing the machine.

## Gateways

A gateway is an OpenAI-compatible chat endpoint, optionally with a Brave-compatible search endpoint.
The default is Pollium's Sentinel at `https://gateway.pollium.io`: `POST /v1/chat/completions` with
`Authorization: Bearer <key>`, and `GET /res/v1/llm/context?q=` with `X-Subscription-Token: <key>`. It
serves `claude-opus-5-5`, `claude-sonnet-5-5` and `claude-sonnet-4-5`. Each agent role has a model; the
adversarial reviewer should run on a different model from the writer where one is available.

## Quality gates

A paper reaches the researcher only after these pass, and a failure sends it back to the fleet:

- `craft/prose_lint.py` on every `.tex` file, against [../craft/writing.md](../craft/writing.md).
- `figkit.check` on every figure at the template's width, against [../craft/figures.md](../craft/figures.md).
- Every `\cite` resolved through Crossref, OpenAlex or arXiv to a record whose title, authors and year
  match, and checked to say what its sentence claims. This check uses no model.
- Every number in the text traced to a file or metric in a run, every figure to the script that draws it.
- No open objection from the adversarial reviewer. Its output is a list of critique items with
  location and evidence, never an acceptance score.

## Review and export

The researcher walks four queues before a paper is validated: claims sorted by risk (interpretation
before data), references, the novelty dossier, and key results with a re-run button. The export is the
LaTeX project, its build, and a signed record of what the researcher checked with a declaration of AI
use. Science never submits to a venue or a preprint server.
