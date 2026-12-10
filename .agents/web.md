# The web

`packages/apps/web` is the console, React 19 + Vite + HeroUI + Tailwind 4 on `@pollium/readable-react`
(its guide ships at `node_modules/@pollium/readable-react/AGENTS.md`). Its look is Omni's console, an
inset panel on a grey side with one accent, and its tokens live in `src/assets/styles/index.css`
(`side`, `panel`, `band`, `raised`, `line`, `hover`, `pressed`, `faint`, plus `paper` and `ink` for
rendered papers and `live`, `wait` and `stop` for status). One font family, Inter, is used everywhere,
paper previews and commands included, so `--font-mono` points at Inter too. Status is coloured text
(`StatusText`), never a dot. Rows, nodes and cards carry no decorative icons, and an icon earns its place
only on a control (close, open in a tab, search) or a page title. Choices use HeroUI (`SelectField` wraps
its `Select`), never a native `<select>`.

## Where the data comes from

The browser keeps only the session, the places opened recently and a few view preferences, and asks the
api for everything else. `src/main.tsx` mounts the app with Readable's `mount`, which keeps the session
in `localStorage` as `science.session` and sends every request to `/api` on the console's origin. Vite
proxies `/api` to `API_URL` (`http://localhost:4300` by default) with `changeOrigin: false`, so the
editor's Origin check sees the console's host. There is no gateway proxy, so the key never reaches the
browser, and the sample a researcher sees is the lab the api seeded for them.

Pages read with `useQuery(<domain>Routes.<endpoint>)` and write with `useMutation`, and the writes made
most often (decisions, renames, settings, role models) patch the cache at once and roll back when the api
refuses. Live frames patch the same cache through `useChannel`. `ScienceLayout` holds the lab's room on
`/live` (`app/navigation/use-lab-live.ts`), so pipelines and reviews change on every page, the pipeline
page joins its own room with `usePipelineLive`, and a chat joins its room on `/live/chats` with
`useLiveChat`. The workspace's files, compile, PDF and the writer's stream need a raw body, so
`paper/utils/workspace.ts` and `paper/utils/writer.ts` reach them with `call`.

## Layout

Pages are discovered from `src/modules/*/pages/{guest,protected}/**/index.tsx`, and the folder is the
path. Every protected page is framed by `app/layouts/ScienceLayout` (sidebar, ⌘K, `G` + letter, `N` for a
new pipeline, toasts) and opens with `Bar`, the one header, which carries the sidebar toggle at its left
edge, the page's title or breadcrumb and actions, then the theme and the account menu at its right.
Collapsing the sidebar (`app/navigation/sidebar`, kept in `science.sidebar`) animates its width to zero,
and anything that measures its box, like the fleet graph, refits on resize.

The sidebar works as Pollium's does. Inside `/chats` it lists the conversations under a link back and a
new chat. Each row (`chats/components/ChatLink`) shows a ⋮ menu with Rename and Delete on hover and
always on the open chat. A double click renames it in place, and deleting asks first through
`shared/components/ConfirmDialog`. The chat pages put Pollium's conversation search in the centre of the
header (`ChatOmnibar` in the `center` slot of `Bar`), a pill with the chat's title that opens a filtered
list of every chat. Inside `/pipelines/:id` the app's places give way to the pipeline's own sections
(`PipelinePanel`, built from `sectionsOf` in `pipelines/utils/tabs.ts`) under a link back to every
pipeline. Both panels share one grid cell and cross-fade, so the incoming panel waits for the outgoing
one to leave. A section is `?tab=` on the pipeline's url, and phones get the same sections as a tab row.

Rows are one line with no markers in front of them, and ages are compact (`elapsed` gives `6m` or `2h`).
Stat tiles carry a label and a number, nothing under them, and pipelines have no colour of their own.
`Dialog` opens centred or, with `placement='right'`, as a side panel (Gateways' model for each role), and
renders into `document.body` so it works inside transformed parents. Anything that scrolls inside a
floating card scrolls in HeroUI's `ScrollShadow` with the bar hidden, outside the card's header and
buttons. The `glass` class is Pollium's glass surface, the raised colour at 52% under a 20px blur with
some saturation, and every floating container uses it, from the fleet's cards to dialogs, the command
picker, the graph's controls and the paper's comment cards.

## Home and chats

Home asks what the researcher wants to research above Pollium's composer. Below it the layout is
Science's own, in the manner of Cloudflare's dashboard, with three columns of rows for the open
pipelines, what waits for review and the places opened recently (`app/navigation/recents`, kept in
`science.recents`), and a banner with a grained gradient for the newest review item. Analytics close the
page with cards for the six metrics `GET /metrics` computes from the usage ledger over 24 hours or 7 days.
Charts are `home/components/TrendChart`, one series in `--series` (the dataviz skill's validated blue for
each mode), a 2px line over a 10% wash, hairline gridlines, a crosshair and tooltip on hover and a
screen-reader table. A metric with nothing to plot shows a faint wave and "No data".

Sending from Home starts a chat (`modules/chats`, `/chats/:id`), Pollium's chat aimed at starting a
pipeline. The api answers each turn in a queued job, and the page follows `chat.turn` frames as the lead
writes and takes the stored chat from `chat.saved`. The lead searches the literature and reads the lab's
pipelines, machines and templates, citing only what a search returned. Every call lands in the turn's
`work` (`WorkStep` in `contracts/chats`) and shows as Pollium's work trace, a line that names what is
running with a step count and the seconds, folding into a summary such as "Worked through 6 steps · Ran 3
searches, Checked your machines" that opens on a timeline with each search's sources. The gateway does
not return the model's reasoning, so the trace shows only real calls and the text written between them,
and "Thinking" only while a request is in flight. When the plan is clear the lead ends a reply with a
fenced `pipeline` block, which the api keeps as the chat's `draft` (`PipelineDraft`) and the page hides
and turns into a card. Starting the pipeline opens `/pipelines/new?chat=` filled from that draft. The
pipeline keeps the chat's id, and when the fleet starts, the orchestrator's brief carries the
conversation with the text of its files and its sources, cut to about 10,000 tokens by shortening the
longest parts first. The files themselves do not reach the workspace.

`shared/components/Composer` is Pollium's composer, a tinted field that grows, an attach button, an
optional pill (`choice`) for the model or the recipient and a send button that appears with text, and it
is the only text box that talks to an agent. It clears at once on send and gives the text, files and
command back when the api refuses, as it does with 409 while the lead is still answering. Given
`intents`, it takes Pollium's slash commands. A `/` opens a picker of the pipeline kinds and, when the
choice carries a `command`, "Choose the model" in the same picker. The + becomes a menu with Add files
and the kinds, and a chosen kind sits in the field as a token that Backspace removes. The turn carries it
as `intent`, and the lead's prompt on the api steers toward that kind of pipeline (`INTENT_PROMPT`).

## Pipelines

A new pipeline (`/pipelines/new`) is a stepper drawn like Apple's setup screens. Each screen asks one
centred question, with a line under it only when the line adds something. Choices are soft filled cards
that take a dark ring and a check when chosen, templates are tiles with their first page, limits and
checkpoints are grouped lists with iOS switches (`Toggle`), and one wide Continue sits at the bottom
under the step dots and Back on top. The steps follow the kind (`stepsOf`). A frontier or methods
pipeline asks for the area and its seed papers, the template, the machine and limits, and the
checkpoints, and takes the lab's default gateway. A revision asks for the project and skips the template,
though only the project's name and file list reach the api while its upload is being built. Each limit,
on spend, tokens and GPU hours, has a switch (`shared/components/Switch`), and off reads "No limit". The
last step lays the plan out with a link back to each part. Coming from a chat or with `?kind=` skips the
first step.

A pipeline's page reads the pipeline, its agents, messages, tasks, reviews, comments, papers, questions,
drafts, workspace and machine, and its room keeps them current. The fleet tab's header shows the
question, kind and stage once, the stage track names only the current stage, coloured by the pipeline's
status, and the bar on top carries the status and Pause.

The fleet tab is a whiteboard at full width with floating panels, and the graph fits itself into the room
they leave. Tasks is pinned to the left as
Pollium's to-do list, with no card around it, a title with the count that folds to the task in progress,
a rail of steps with Pollium's icons and a scroll of its own. It is the pipeline's to-do list
(`contracts/tasks`), which agents tick off and grow, naming whoever added a task after the plan, and a
task the researcher adds for an agent, or leaves to the orchestrator, reaches the fleet as a note. Above
it float the decision an agent waits for (`review/components/DecisionCard`, folding to a pill) or the
selected agent, each tied to its node by a thin line that runs behind the other nodes. The list lies on a
`veil`, a blurred band of the canvas that fades out at its right edge, so a node panned under it blurs
away instead of colliding with the text. Messages floats alone on the right, oldest first, and the box
under it writes to any agent. Its rows have no card: each leads with the first sentence of the message,
cut by `headlineOf` in `utils/messages.ts`, and the rest folds under it in two lines until a click opens
it. Four tabs filter the feed, and Open collects the questions and objections whose pair of agents has
said nothing since, judged over every message and not only over the last thirty that are drawn. Deciding on the graph or in Review is the same request, so the node stops
waiting when its `agent.changed` frame arrives. Besides approving, sending back and rejecting, the
researcher can leave the choice to the agent (`delegated`), which reports what it chose.

The fleet graph is `@xyflow/react` drawn on a grid. Each agent has a `lane` and a `row` from the api, but
those are only where the orchestrator created it: `utils/layout.ts` re-places the agents for whoever is
looking, ordering the columns and the rows inside them so the wires cross as little as they can, with the
orchestrator always in the middle column so that the agents it talks to sit on both sides of it, and
`hooks/use-placement.ts` keeps the last arrangement and holds it until a new one removes at least two
crossings, so the cards do not jump each time two agents speak for the first time. `utils/routing.ts`
turns the slots into positions and orthogonal paths that run only through the corridors between lanes
and the gaps between rows, ordering the tracks where wires share a corridor so that they cross least,
and `utils/crossings.ts` counts those crossings on the drawn paths, which is what the layout minimises.
`pnpm --filter @science/web test` holds the layout to that on two real fleets. Messages fold into one edge per pair of agents, with an arrow at each end that receives. The last few
messages run a dot along their edge, planned agents are dashed, and selecting an agent dims every edge it
is not on. Live edges and their dots take `--series` and a moving dash, and only the agent waiting for
the researcher gets a soft amber border. A tally under the graph counts agents by status. xyflow 13 reads
`fitView` padding as pixels, not as a fraction.

Literature opens on the chosen question and its novelty dossier, with the questions set aside folded
into rows, and the dossier opens in a side sheet (`DossierSheet`). Links from a review into a pipeline
carry `backTo(...)` state, so the breadcrumb and the sidebar lead back to that review item. The workspace
tab is the editor alone, with its machine as a link to open it in a tab. It calls
`POST /workspaces/:id/editor-session`, which starts the container and sets the editor's cookie, and then
frames the workspace's `editorUrl`.

The Terminals tab is a grid of every terminal the agents have open, read from
`GET /pipelines/:id/terminals` and kept live by `useTerminals` on `/terminals/live` up to the 600 lines
the api keeps. Tiles follow Vercel's Geist terminal theme (vercel.com/geist/terminal). The `--term-*`
tokens hold its light field (#fbfbfa) and pure black dark field, the output is set in Geist Mono (the one
exception to Inter, so columns line up), the working directory sits above a ▲ prompt that turns red when
the command fails, and success, warning and error lines carry ✔, ▲ and ✖. The output follows new lines
unless the researcher has scrolled up. Each terminal is a window that drags by its title bar, resizes
from its corner, comes to the front when touched and fills the board on a double click. Windows start
tiled, Tidy up tiles them again, positions are kept in `science.terminals.<id>`, and below 48rem they
stack in a column. Chips filter by agent, and `?agent=` preselects one, as the fleet's agent panel does.

## Paper

The Paper tab is a LaTeX editor over the pipeline's workspace, laid out like Overleaf in `modules/paper`.
Files sit on the left, Monaco in the middle and the compiled PDF always on the right, drawn with pdf.js
under a toolbar with the page you are on, zoom, fit to width and download. A divider drags to any split
from a quarter to seven tenths (`science.paper.split`) and stops before the editor gets too narrow. Edits
save themselves through the api to the runner, and the paper compiles after a short pause, or only on ⌘S
when the menu beside Compile says so (`science.paper.auto`). Compiling runs latexmk on the machine and
reloads the preview, with each error linked to its line. `paper/utils/monaco` loads only the editor
core, the contributions it needs and the Python and Markdown grammars, registers Monarch grammars for
LaTeX and BibTeX, and defines a light and a dark theme from the tokens. Each file is a Monaco model, so
undo history and scroll survive switching files, and the chunk loads only with the tab. The sample's two
workspaces on this machine are `deploy/workspace/demo` and `deploy/workspace/revision`, so testing the
tab writes to those folders, and they must be restored before committing.

Review toggles the fleet's comments, which float on glass over the left edge of the PDF, each level with
the lines it names and tied to them by a thin line with a dot, as in Pollium's viewer. Those lines carry
a tracked decoration (`utils/remarks`) that follows edits. A figure's comments stack at the top when that
figure is previewed. A card opens on click, and a click on the PDF closes it. Apply replaces the lines
with the suggested rewrite one sentence per line, Undo puts them back, and a resolved comment shrinks to
a pill with Undo. Every decision goes to the api, which tells the agent that wrote the comment, so a
proposal that is not a rewrite goes back to the fleet. Review is on by default on wide screens when there
are comments.

The composer floating over the source is Home's, and asks the writer to change the selected lines or the
paragraph under the cursor. ⌘I focuses it, because ⌘K belongs to search. The request goes to
`POST /workspaces/:id/rewrite`, whose prompt on the api (`workspaces/services/writer.ts`) sends the whole
file for context, states the writing standard as moves with a sentence-length band and one anchor
paragraph, and forbids new numbers, results and citations. The reply streams into a view zone under the
passage as a word diff (`utils/diff`, `utils/proposal`), and the document changes only on Accept (⌘↵).
Discard or Esc drops it, and ⌘Z undoes an accepted edit.

Paper figures are PDFs in each workspace, drawn with `craft/figkit.py` from the scripts in
`scripts/figures/`. A draft reads its figures from the paper's LaTeX, and a figure review names the file
it is about, which the review page and the fleet's decision card load through the workspace's file route,
a PDF through pdf.js and an image as it is. Template previews in `public/templates/` are the first two pages of the sample paper built
with each real template, and they are regenerated after a template changes (see `AGENTS.md`).

## Review and the lab's pages

A review shows what is being approved before asking. The paper is drawn from its draft, a question from
the chosen candidate, a figure from its file in the workspace. The researcher signs off each claim, and the decision card
asks one question per kind (`review/utils/decision`) and names what approving does. The ticked claims
live only in the page (`review/utils/store`), and the decision sends the outcome and the note. Clusters
lists the lab's machines and refreshes every 5 s. A machine's memory names its swap when it has some,
which the runner reads with each heartbeat. A click on a machine folds its pipelines away, a double
click on its name renames it in place with the chat's `shared/components/RenameField`, and a right
click opens a glass menu at the pointer whose Delete asks first and shows the api's refusal while
workspaces remain. The connect dialog asks the api for a one-time token with the command for each
system, then polls until the machine calls in. Gateways shows each
gateway's status from the api's probe, adds one through a form the api tests before saving, and sets the
model for each role. Templates sets the lab's default, and Settings switches the gates.

Gates before calling a change done: `pnpm --filter @science/web typecheck`, `lint`, `build`, and the
pages you touched seen in a browser in light and dark, at desktop and phone width.
