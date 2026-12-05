# Science — agent guide

Science is Pollium's research platform. A researcher gives a few papers that describe an area, and a
fleet of agents surveys it, finds a question nobody has answered, proves it is open, answers it on the
researcher's own machines and writes the paper, which the researcher reviews and signs off before it
leaves. The same fleet writes methods papers against published methods, and improves a LaTeX project
the researcher imports. Every pipeline runs in its own Ubuntu container, with VS Code in the browser so
the researcher can watch and step in. pnpm monorepo:

| Package | What it is | Port |
|---|---|---|
| `packages/apps/web` (`@science/web`) | the console (React + Vite + HeroUI + `@pollium/readable-react`): home, review, pipelines with the fleet graph, workspace, terminals, paper and literature, clusters, gateways, templates, settings | 5181 |
| `packages/apps/api` (`@science/api`) | the [Readable](https://github.com/Pollium/Readable) app behind it: labs and sign-in, pipelines with their agents, tasks, reviews, literature and drafts, the lead's chats, gateways and usage, clusters, workspaces and terminals, the live channels and the runner's channel | 4300 |
| `packages/apps/runner` (`@science/runner`) | the daemon on a researcher's machine: it dials the api, starts workspace containers, reads and writes their files, compiles, runs commands and tunnels code-server | — |
| `packages/shared/contracts` (`@science/contracts`) | every domain and wire type, one folder per domain | — |
| `deploy/workspace` | the Ubuntu 24.04 image every workspace runs: code-server, TeX Live, Python, root through sudo | — |
| `templates/` | the paper templates copied into a workspace when a pipeline starts: arXiv (default), REVTeX 4.2, Springer Nature, NeurIPS 2025, ICML 2026, IEEE and Elsevier, plus the sample paper their previews are built from | — |
| `craft/` | the writing and figure standards the agents are held to, and the checks that enforce them | — |

**Everything the console shows comes from the api.** The first sign-in in development opens a lab
seeded with a sample, because `.env` sets `SCIENCE_SAMPLE=true`. It holds four pipelines with their
fleets, the lab's gateway, a fortnight of usage, and the workstation that the runner on this machine
attaches to, which serves the two LaTeX projects under `deploy/workspace/` that the Paper tab edits and
compiles. The browser never sees the gateway key, because the lead's chats and the paper's writer reach
the gateway through the api.

## How it works

```
researcher ──▶ web ──▶ api ──▶ fleet (agents, one loop each) ──▶ gateway /v1/chat/completions, /res/v1/llm/context
                         │            └── tools run inside the workspace, through the runner
                         └──ws──▶ runner on a connected machine ──▶ Ubuntu container (code-server, the pipeline's files)
web iframe ──▶ api /workspaces/:id/ ──tunnel──▶ runner ──▶ code-server in that container
```

- A cluster is any machine that runs the runner: a server, a workstation, a laptop. The connect command
  installs it and it dials out to the api, so no port is opened on the machine.
- A workspace is a directory in a container. Agents have root inside it and install what the plan
  needs; budget, time limit and network rules are enforced by the runner outside it.
- The default gateway is Pollium's Sentinel at `https://gateway.pollium.io`: chat for thinking and Brave
  search for the literature and novelty checks. The key lives in the root `.env` as `GATEWAY_KEY`.

## Commands

```
pnpm install
pnpm infra                                    # builds the workspace image, starts Postgres on :5442 and Redis on :6389 (compose project science-dev)
pnpm dev                                      # infra, then the api (:4300), the web (http://localhost:5181) and the runner
pnpm typecheck && pnpm lint && pnpm test      # the gates a change must pass
pnpm --filter @science/web build              # tsc --noEmit && vite build
python3 craft/prose_lint.py paper/sections/*.tex
docker exec science-dev-postgres-1 psql -U science -d postgres -c 'DROP DATABASE science WITH (FORCE)' -c 'CREATE DATABASE science'
docker run --rm -v "$PWD/templates:/tmp/templates:ro" -v "$PWD/packages/apps/web/public/templates:/tmp/previews" science-workspace:dev bash /tmp/templates/render-previews.sh /tmp/previews
```

After dropping the database, restart `pnpm dev`, because the api creates its tables only when it starts;
the next sign-in then seeds a fresh sample lab. Commits go to `main` and are pushed to
`Pollium/Science`, with no co-author line.

This file is a router, not a manual. Read the file that matches your task before writing code.

| If you are going to… | Read |
|---|---|
| Build the api, the runner or the fleet, or change how a pipeline runs | [.agents/architecture.md](.agents/architecture.md) |
| Work in the web | [.agents/web.md](.agents/web.md) |
| Change what the agents write, or how they judge prose | [craft/writing.md](craft/writing.md) |
| Change how the agents draw figures | [craft/figures.md](craft/figures.md) |
| Know the quality bar for code — what not to write, comments included | [.agents/anti-slop.md](.agents/anti-slop.md) |
| Know what similar products do and where they fail | [docs/landscape.md](docs/landscape.md) |

## Deploying

Production runs on Quantum, the PaaS that deploys Pollium's other apps, which builds the stack in
`compose.quantum.yml` and redeploys it whenever `main` is pushed. The stack holds Postgres and Redis on
their own volumes, the api from `packages/apps/api/Dockerfile` and the web from
`packages/apps/web/Dockerfile`, which nginx serves with `deploy/nginx.conf`. The api image runs the
bundle `vite build` makes with `node dist/server.js`, and the templates and the standards are inlined in
that bundle, so the image carries neither folder. Sign-in is Omni's, the sample is off and the fleet is
on. The compose file opens with the inputs the stack is given, which are `POSTGRES_PASSWORD`,
`JWT_SECRET`, `OMNI_URL`, `OMNI_API_URL`, `OMNI_SERVICE_KEY`, `ENCRYPTION_KEY` and `GATEWAY_KEY`, and
`OMNI_ROLE` and `GATEWAY_URL` when the defaults will not do.

`https://science.pollium.io` is the web. Its nginx sends `/api/` to the api without the prefix,
websockets included and with Host and Origin as the browser sent them, so the console and the editor
share one origin as they do under Vite. `https://server.science.pollium.io` is the api itself, which
runners dial at `/runner/live` and Omni's webhooks reach at `/iam/webhooks`. A proxy in front of both
terminates TLS and forwards to the ports the web and the api publish.

## Things that will otherwise burn an hour

- **The first `pnpm infra` takes several minutes**, because it builds `deploy/workspace` with TeX Live.
  The runner starts every workspace container from that image, `science-workspace:dev`.
- **code-server is reached only through the api.** Opening the workspace tab calls
  `POST /workspaces/:id/editor-session`, which starts the container and sets a signed HttpOnly cookie
  scoped to `/api/workspaces/:id/editor`. The runner relays each connection to code-server on
  `127.0.0.1:8443` inside the container, so the port is open neither on the machine nor to other
  containers. The editor checks the Origin header, which is why Vite proxies `/api` with
  `changeOrigin: false`.
- **`.env` holds four secrets and nothing commits them.** `GATEWAY_KEY` is the server's key for the
  default gateway, `JWT_SECRET` signs sessions, `ENCRYPTION_KEY` (64 hex characters) encrypts the keys a
  lab adds for its own gateways, and `RUNNER_CREDENTIAL` is shared by the dev runner and the sample
  lab's workstation so that it attaches without a connect step. Until someone signs in the runner keeps
  calling every 10 seconds.
- **The api runs in UTC.** Postgres `timestamp` columns carry no zone, so `src/environment.ts` sets `TZ`
  before anything reads one.
- **Two apis on one Redis hear each other.** Events and room sends travel on the `science:events` channel,
  so a second checkout running its own api needs its own Redis, or it will act on the other's events.
- **Readable mounts every file in a module's `controllers`, `models`, `events`, `queues`, `gateways` and
  `tools` folders.** Helpers go in `services/`; the lead's tools live there for that reason.
- **Some template files are vendored.** REVTeX, IEEEtran and elsarticle come from TeX Live in the
  image. `neurips_2025.sty` (neurips.cc), `icml2026.sty` and `.bst` (icml.cc) and `sn-jnl.cls` with
  `sn-nature.bst` (springernature.com) are copied as their publishers distribute them; replace them
  with the new year's files rather than editing them.
- **Sign-in goes through Omni, Pollium's identity service, or through a dev door.** With `SIGN_IN=omni`
  and `VITE_OMNI_URL` set, "Continue with Pollium" hands off to Omni and `/auth/callback` exchanges the
  code for Omni's own JWT. The api accepts it because its `JWT_SECRET` is Omni's, reads the person from
  Omni's directory with `OMNI_SERVICE_KEY`, and makes their lab the active Omni organization. Omni's
  signed webhooks at `/iam/webhooks` cut revoked sessions and remove deleted accounts. With
  `SIGN_IN=dev`, `POST /sessions` signs in the sample researcher instead, which tests and offline work
  rely on. Either way the web keeps the token in `localStorage` as `science.session`.
- **A package's type that a decorated parameter names is imported with `import type`.** Decorator
  metadata keeps a plain import alive in the bundle, so `node dist/server.js` stops at boot because
  fastify exports no `FastifyRequest`, which neither `pnpm dev` nor the tests ever notice.

Code style: 4-space indent, single quotes, semicolons, `if(` / `}else{` / `try{` / `}catch{`
with no space, `class Name extends Base{`, `interface Name{`, private `#fields`, no comments,
English identifiers and copy.
