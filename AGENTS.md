# Science — agent guide

Science is Pollium's research platform. A researcher gives a few papers that describe an area, and a
fleet of agents surveys it, finds a question nobody has answered, proves it is open, answers it on the
researcher's own machines and writes the paper, which the researcher reviews and signs off before it
leaves. The same fleet writes methods papers against published methods, and improves a LaTeX project
the researcher imports. Every pipeline runs in its own Ubuntu container, with VS Code in the browser so
the researcher can watch and step in. pnpm monorepo:

| Package | What it is | Port |
|---|---|---|
| `packages/apps/web` (`@science/web`) | the console (React + Vite + HeroUI + `@pollium/readable-react`): home, review, pipelines with the fleet graph, workspace, paper and literature, clusters, gateways, templates, settings | 5181 |
| `packages/shared/contracts` (`@science/contracts`) | every domain and wire type, one folder per domain | — |
| `deploy/workspace` | the Ubuntu 24.04 image every workspace runs: code-server, TeX Live, Python, root through sudo | 8443 |
| `templates/` | paper templates copied into a workspace when a pipeline starts; `arxiv` is the default | — |
| `craft/` | the writing and figure standards the agents are held to, and the checks that enforce them | — |

**Today the web is an interface mockup.** Its data comes from `src/mock/`, typed by the contracts, and
the workspace tab frames a real code-server container from `docker-compose.dev.yml`. The api, the
runner and the fleet are designed in [.agents/architecture.md](.agents/architecture.md) and not built.

## How it will work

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
pnpm infra                                    # builds and starts the demo workspace on :8443 (compose project science-dev)
pnpm dev                                      # infra + web (http://localhost:5181)
pnpm typecheck && pnpm lint                   # the gates a change must pass
pnpm --filter @science/web build              # tsc --noEmit && vite build
python3 craft/prose_lint.py paper/sections/*.tex
```

This file is a router, not a manual. Read the file that matches your task before writing code.

| If you are going to… | Read |
|---|---|
| Build the api, the runner or the fleet, or change how a pipeline runs | [.agents/architecture.md](.agents/architecture.md) |
| Work in the web | [.agents/web.md](.agents/web.md) |
| Change what the agents write, or how they judge prose | [craft/writing.md](craft/writing.md) |
| Change how the agents draw figures | [craft/figures.md](craft/figures.md) |
| Know the quality bar for code — what not to write, comments included | [.agents/anti-slop.md](.agents/anti-slop.md) |
| Know what similar products do and where they fail | [docs/landscape.md](docs/landscape.md) |

## Things that will otherwise burn an hour

- **The workspace iframe needs code-server running.** `pnpm infra` builds `deploy/workspace` the first
  time, which takes several minutes for TeX Live. The web reads its URL from `VITE_WORKSPACE_URL`,
  `http://localhost:8443/?folder=/workspace` when unset.
- **The web runs on plain http in dev.** An https page cannot frame an http code-server, so the Vite
  server has no TLS until the api proxies workspaces on the same origin.
- **The dev session is a sample.** `/sign-in` stores a demo token in `localStorage` (`science.session`)
  and nothing checks it; real sign-in goes through Omni.

Code style: 4-space indent, single quotes, semicolons, `if(` / `}else{` / `try{` / `}catch{`
with no space, `class Name extends Base{`, `interface Name{`, private `#fields`, no comments,
English identifiers and copy.
