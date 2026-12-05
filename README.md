# Science

A research team of agents for your own lab. Give Science a few papers that describe an area and a
fleet of agents surveys it, finds a question nobody has answered, shows you why it is open, answers it
on your own machines and writes the paper. You review every claim before anything leaves. The same
fleet writes methods papers against the published methods, and improves a LaTeX project you import.

![The fleet working on a methods paper](docs/screenshots/fleet.png)

Every pipeline runs in its own Ubuntu container on a machine you connect, a server or your laptop, with
VS Code in the browser so you can watch the agents work and step in.

![VS Code inside the pipeline's workspace](docs/screenshots/workspace.png)

Before a question gets any compute it comes with a novelty dossier, the searches run, the sources, how
much of the literature they cover and the closest prior work, and you approve it.

![Candidate questions with their novelty dossiers](docs/screenshots/literature.png)

The paper is a LaTeX project you can edit by hand, with the compiled PDF beside it. Every change the
fleet proposes is tied to the lines it would replace, and you apply it, undo it or dismiss it.

![Comments from the fleet on an imported manuscript](docs/screenshots/paper.png)

Nothing is final until you have walked the claims, the references and the checks.

![The review of a finished manuscript](docs/screenshots/review.png)

## Status

This is the interface mockup the product will be built from. Pipelines, agents and results are sample
data; the workspace is a real container. The writing and figure standards the agents follow, and the
checks that enforce them, are in [craft/](craft/). The api, the fleet and the runner are designed in
[.agents/architecture.md](.agents/architecture.md).

## Running it

```
pnpm install
pnpm dev
```

`pnpm dev` builds and starts the demo workspace (the first build takes a few minutes for TeX Live) and
serves the console at http://localhost:5181. Copy `.env.example` to `.env` and set `GATEWAY_KEY` to
your Pollium gateway key.

Connecting a machine will be one command:

```
curl -fsSL https://science.pollium.io/connect | sh -s -- <token>                      # Linux, macOS
$env:SCIENCE_TOKEN="<token>"; irm https://science.pollium.io/connect.ps1 | iex         # Windows
```
