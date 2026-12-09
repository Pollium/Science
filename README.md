# Science

Science is a research team of agents that works on your own machines. You give it a few papers that
describe an area, and a fleet of agents reads the literature, finds a question nobody has answered,
shows you why it is still open, answers it with real experiments and writes the paper. Nothing leaves
until you have signed off every claim.

![The fleet working on a methods paper, with its tasks on the left](docs/screenshots/fleet.png)

Every screenshot here is the running app with the sample lab that a development sign-in opens.

## How a pipeline goes

You start by saying what you want to research, in your own words or with the papers attached, and the
lead agent works out the pipeline with you in a chat.

![Home](docs/screenshots/home.png)

A question gets no compute until it comes with a novelty dossier, which says how many papers the fleet
read, how much of the literature its searches covered, which prior work comes closest and which
questions it set aside because someone had already answered them.

![The question a pipeline is answering, with its closest prior work](docs/screenshots/literature.png)

Each pipeline runs in its own Ubuntu container on a machine you connect, whether a server, a
workstation or your laptop. You can follow every command the agents run there, and open the workspace
in VS Code when you want to step in.

![The terminals the agents have open](docs/screenshots/terminals.png)

![VS Code inside the pipeline's workspace](docs/screenshots/workspace.png)

The paper is a LaTeX project you can edit by hand, with the compiled PDF beside it. The fleet's comments
sit next to the lines they are about, and you apply, undo or dismiss each one.

![The paper with the fleet's comments](docs/screenshots/paper.png)

At the end you read the paper claim by claim, with the checks the fleet already ran beside it, and only
your approval lets it leave the workspace. The same fleet also writes methods papers that benchmark
against the published methods, and revises a LaTeX project you import.

![Signing off a revised manuscript](docs/screenshots/review.png)

## Running it

You need Node 22 or newer, pnpm and Docker.

```
cp .env.example .env
pnpm install
pnpm dev
```

Before the first run, fill `JWT_SECRET`, `ENCRYPTION_KEY` and `RUNNER_CREDENTIAL` in `.env` with
`openssl rand -hex 32`, and set `GATEWAY_KEY` to your Pollium gateway key. The first `pnpm dev` takes a
few minutes because it builds the workspace image with TeX Live. Then open http://localhost:5181, where
Continue with Pollium opens the sample lab you see above.

## Connecting a machine

Connect a machine on the Clusters page gives you a one-time token. On Linux or macOS, this installs the
runner, which dials out to Science, so no port is opened on the machine.

```
curl -fsSL https://science.pollium.io/connect | sh -s -- <token>
```

[AGENTS.md](AGENTS.md) explains how the code fits together, and [craft/](craft/) holds the writing and
figure standards the agents are held to.
