# Architecture

How Science is built and how a pipeline runs through it. The api is the only backend and runs the fleet
in its own process, the runner on each connected machine does everything that touches a container, and
the web talks to the api alone, all three typed by `packages/shared/contracts`. Each decision carries the
failure it is designed against, with the evidence in [../docs/landscape.md](../docs/landscape.md),
section 16, and what is designed but not built is gathered at the end.

## The api

`packages/apps/api` is a Readable 0.5.3 app on port 4300, with Postgres for records and Redis for queues
and events. `src/server.ts` runs `loadEnvironment` from `src/environment.ts`, which sets `TZ=UTC` and
loads the root `.env` without overriding variables already set, then hands Readable every file matching
`modules/*/*/*.ts`. Dev runs it under `node --watch` over vite-node in SSR transform mode for every file,
because vite-node closes its dev server once the entry returns and Readable discovers modules after that.
Tests run against `sqlite::memory:` through `useApp` in `tests/app.ts`.

A researcher signs in through Omni, Pollium's identity service, when `SIGN_IN=omni`. The web hands off
to Omni and exchanges the code it brings back for Omni's own JWT, which the api accepts because the two
share `JWT_SECRET`. On the first call the iam module reads the person from Omni's directory, creates the
researcher under their Omni id, and opens the lab that is their active Omni organization, or a lab of
their own while that is Omni's default organization, which holds every account. Omni's signed webhooks
at `/iam/webhooks` cut sessions a password change revokes, remove deleted accounts and follow an
organization switch, and an admission is cached for 30 seconds per api instance. While `SIGN_IN=dev`,
`POST /sessions` signs the sample researcher in instead. A researcher belongs to a lab through a member
row. Controllers take the lab from the session with `CurrentLab()`
and every query filters on it, so another lab's records answer 404 and a pipeline is refused unless its
cluster and gateway belong to its lab. The lab's settings hold the gates, which the fleet reads with
`gatesOf`. With `SCIENCE_SAMPLE=true` the first sign-in also seeds the lab through one seed per slice in
order, with ids from `sampleId(labId, '<domain>:<mockId>')` so that a later seed or a test can name what
an earlier one made. Sample pipelines have no fleet run, so they never run, and their copy follows
`craft/writing.md` because it is what the product says the agents write.

Services persist and then emit on the `/live` channel. Each connection joins its lab's room, which gets
`pipeline.changed`, `pipeline.removed` and `review.changed`, and `pipeline.watch` adds the pipeline's room
with its agent, message, task, question, paper, comment and draft frames. The services also emit domain
events (`pipeline.created`, `paused`, `resumed` and `removed`, then `review.decided`, `message.sent`,
`task.requested`, `comment.decided` and `question.chosen`), and the fleet acts only on those, so no
domain module calls it.

A chat belongs to one researcher. Each turn runs as a `LeadQueue` job, so the answer finishes with the tab
closed, and a turn sent while the lead is answering gets 409 `Chat::Busy`. The lead answers in at most six
rounds, calling tools that search the literature and read the lab's pipelines, machines and templates
through `LabDirectory`, and `/live/chats` carries `chat.turn` about ten times a second while it writes.

## Gateways

A gateway is an OpenAI-compatible chat endpoint, optionally with Brave's LLM context search. The default
is Pollium's Sentinel at `https://gateway.pollium.io`, where `POST /v1/chat/completions` and
`GET /res/v1/llm/context?q=` take the key as a bearer token and as `X-Subscription-Token`. Pollium's
gateway uses the server's `GATEWAY_KEY` and never stores it, while a key the lab adds is encrypted with
`SecretCipher` under `ENCRYPTION_KEY` and shown only as its first 8 characters, an ellipsis and its last
4. Adding a gateway and checking its status probe it with an empty chat request and a search with no
query, which cost nothing. `modelFor(labId, role)` gives each role the model assigned on the Gateways
page, or else Gemini 4 Carbon for the surveyor, environment, experimenter, figures and citations agents and Opus
for the rest, and the reviewer should run on a different model from the writer where one is offered.
`llmFor(labId)` gives `converse` and `search`, and every call records its requests, tokens and spend in
the usage ledger (`recordEntries`, or `recordUsage` for one entry), from which `/metrics` and each
gateway's numbers are computed.

## A pipeline

```
survey ──▶ gap ──▶ [you approve a question] ──▶ plan ──▶ run ──▶ write ──▶ critique
       ──▶ review ──▶ [prose_lint and figkit pass, then you sign off] ──▶ complete
```

On `pipeline.created` the fleet queues a `fleet-start` job, which provisions the workspace on the
pipeline's cluster at `pipelines/<id>` under the runner's root, with half the machine's cores and memory,
starts its container, copies the template into `paper/` and the standards into `craft/`, and gives the
orchestrator its brief. If that fails the orchestrator shows as blocked with the reason and the sweep
tries again a minute later. A revision starts from the researcher's own project instead of a template.
The stepper zips the folder they pick, or sends their zip, to `POST /projects`, which refuses paths that
leave the project and symlinks, drops build products, finds the main file and the template from its
`\documentclass`, and keeps the files in Postgres until provisioning writes them into `paper/` and
deletes them.

The orchestrator writes the plan as tasks, creates agents in lanes it names, each in the next row of its
lane, assigns the first tasks and opens checkpoints. From then on any agent may add, take, finish or drop
a task and message any other. Each role has its tools (`fleet/services/tools/roles.ts`), and
`run_command` goes through the terminals. Only the orchestrator moves the stage, and it cannot leave gap
or review before the researcher approves the question or the paper when the pipeline asks for that
checkpoint. A candidate question carries its novelty dossier (sources, a coverage estimate, the closest
papers and the ones that could not be read), and its verdict is open, answered or partial, never novel.

Each agent's step is a `BaseQueue` job on `fleet-step`, and its loop lives in Postgres as a history, the
summary compaction keeps and the notes waiting for it. A step checks the run, the pause and the limits,
adds the unread notes, calls the role's model with its tools, runs the calls and settles the loop.
Messages, tasks, decisions and comments reach an agent as notes, and a note wakes it. `fleet-sweep` runs
every 60 s, frees what a vanished process had claimed, steps every ready loop and nudges the orchestrator
once when the fleet is idle and nothing waits for the researcher. Because the state is in Postgres, a
restart resumes every running loop, and `FLEET_ENABLED=false` switches the engine off. Dev workspaces
land in `deploy/workspace/pipelines/<id>`, because the dev runner's root is `deploy/workspace`.

The researcher is asked before compute is spent on a question, for figures the fleet is unsure of and
before the paper is final, as the stepper set them. `review.decided` resumes the waiting agent, which
carries on after approve, reworks after changes, stops that line of work after reject, and after delegate
decides on its own and reports what it chose. Limits are spend, GPU hours and tokens, any of them
unlimited, and the api counts them outside the container, so no agent can raise its own budget. GPU hours
are the wall-clock time of each `run_command`. The limits are checked before each step, so a run can go
past one by about a call per working agent, and reaching one pauses the pipeline and opens a limit
review, whose approval raises the limit by as much as was first allowed.

A paper reaches the researcher only after these pass, as the lab's settings ask, and a failure sends it
back to the agent that asked:

- `craft/prose_lint.py` on `paper/sections`, against [../craft/writing.md](../craft/writing.md).
- Every script in `figures/`, which saves its figure through figkit and fails when figkit's check does,
  against [../craft/figures.md](../craft/figures.md).

The citations agent checks each `\cite` through the literature search, and Reviewer 2 leaves objections
as comments with location and evidence, never a score, but neither blocks the paper yet.

## Clusters and workspaces

`science-runner connect` trades a one-time token from the Clusters page, valid for 30 minutes, for a
credential kept in `~/.config/science-runner` with mode 0600, of which the api stores only a hash. The
runner dials `/runner/live` with `GatewayClient`, so it opens no port, reports the machine's facts and
beats every 15 s. A cluster is offline after 45 s of silence and busy at load 0.8 or more. In dev,
`RUNNER_CREDENTIAL` from `.env` attaches this machine as the sample lab's workstation.

The api calls a machine with `runnerHub.call(clusterId, request)`, which gives a typed answer. A field
named `bytes` travels as the binary part of the frame, and a cluster with no runner answers 503
`Runner::Offline`. The hub is a map in one process's memory.

A workspace is a container named `science-<workspaceId>`, started with `--init` from
`science-workspace:dev` with its directory at `/workspace`, where agents have root through sudo. Files,
compile and the PDF go through the runner, which refuses paths outside the workspace, hidden files and
`build/`, and the writer's rewrite streams from `POST /workspaces/:id/rewrite`. `runCommand(labId, …)`
runs a command in the container and resolves with `{ terminalId, exitCode, end, output }`. Its lines are
stored one row each, the newest 600 per terminal, stream on `/terminals/live`, and the compute time is
recorded as usage. The runner stops the command's process group at its time limit, past 64 MiB
of output, on kill, or when its link drops.

The editor is framed through the api, so the web shows it without mixed content or an open port.
`POST /workspaces/:id/editor-session` sets a signed HttpOnly SameSite=Strict cookie scoped to
`/api/workspaces/:id/editor` for 12 hours, and the runner relays each connection under that path through
`docker exec` to code-server on `127.0.0.1:8443` inside the container. The Origin header is checked, which
is why Vite proxies `/api` with `changeOrigin: false`.

## Review and export

Review shows what is being approved and lets the researcher sign off each claim before deciding. The
design goes further, with four queues before a paper is validated (claims sorted by risk, references, the
novelty dossier, and key results with a re-run button) and an export of the LaTeX project, its build and a
signed record of what the researcher checked with a declaration of AI use. Science never submits to a
venue or a preprint server.

## Not built yet

- The connect commands point at `science.pollium.io`, whose install scripts and runner image do not
  exist, so a machine connects by running `science-runner` from a checkout.
- Several api instances, because the hub is in-process and the sweep assumes one worker.
- A network closed except to package mirrors, GitHub and the preprint servers, sealed evaluation with
  results recomputed in a fresh container, a git history with agent and human commits apart, and Slurm
  with Apptainer on shared clusters.
- The export, the review queues, and gates on citations, numbers and open objections.
