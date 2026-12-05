# The web

`packages/apps/web` is the console, React 19 + Vite + HeroUI + Tailwind 4 on `@pollium/readable-react`
(its guide ships at `node_modules/@pollium/readable-react/AGENTS.md`). Its look is Omni's console: an
inset panel on a grey side, one accent, tokens in `src/assets/styles/index.css` (`side`, `panel`,
`band`, `raised`, `line`, `hover`, `pressed`, `faint`, plus `paper`/`ink` for rendered papers and
`live`/`wait`/`stop` for status).

- **One font family, Inter, everywhere**, paper previews and commands included; `--font-mono` points at
  Inter too. Status is coloured text (`StatusText`), never a dot. No decorative icons in rows, nodes or
  cards; an icon earns its place only on a control (close, open in a tab, search) or a page title.
- Choices use HeroUI (`SelectField` wraps its `Select`), never a native `<select>`.

- Pages are discovered from `src/modules/*/pages/{guest,protected}/**/index.tsx`; the folder is the
  path. Every protected page is framed by `app/layouts/ScienceLayout` (sidebar, ⌘K, `G` + letter, `N`
  for a new pipeline, toasts).
- Every page opens with `Bar`, the one header. It carries the sidebar toggle at its left edge, the
  page's title or breadcrumb, the page's actions, then the theme and the account menu at its right.
  Collapsing the sidebar (`app/navigation/sidebar`, kept in `science.sidebar`) animates its width to
  zero, and anything that measures its box, like the fleet graph, refits on resize.
- The sidebar works as Pollium's does. Inside `/chats` it lists the conversations under a link back and
  a new chat. Each row (`chats/components/ChatLink`) shows a ⋮ menu on hover and always on the open
  chat, with Rename and Delete, and a double click renames it in place. Deleting asks first through
  `shared/components/ConfirmDialog`. The chat pages put Pollium's conversation search in the centre of
  the header (`ChatOmnibar` in the `center` slot of `Bar`), a pill with the chat's title that opens a
  filtered list of every chat. Inside `/pipelines/:id` the app's places give way to the
  pipeline's own sections (`PipelinePanel`, built from `sectionsOf` in `pipelines/utils/tabs.ts`), under
  a link back to every pipeline. Both panels share one grid cell and cross-fade, so the incoming panel
  waits for the outgoing one to leave. A section is `?tab=` on the pipeline's url, and phones get the
  same sections as a tab row.
- Rows are one line with no markers in front of them, and ages are compact (`elapsed`: `6m`, `2h`).
  Stat tiles carry a label and a number, nothing under them. Pipelines have no colour of their own.
- A pipeline shows its question, kind and stage once, in the header of the fleet tab. The stage track
  names only the current stage, coloured by the pipeline's status, and the bar on top carries the
  status and Pause. The workspace tab is the editor alone, with the machine it runs on as a link to
  open it in a tab. Agents talk in the Messages panel floating on the right of the graph, oldest first,
  and the researcher writes to any of them from the box under it. Literature opens on the chosen question and its novelty
  dossier, with the questions that were set aside folded into rows.
- `Dialog` opens centred or, with `placement='right'`, as a side panel (Gateways' model for each role),
  and renders into `document.body` so it works inside transformed parents.
- The fleet tab is a whiteboard at full width with floating panels, and the graph fits itself into the
  room they leave. Every pipeline starts with an orchestrator in the first lane, which writes the plan
  as tasks and creates the agents that take them. Tasks is pinned to the left of the whiteboard as
  Pollium's to-do list, with no card around it. It has a title with the count that folds to the task
  in progress, a rail of steps with Pollium's icons, and a scroll of its own. It is the pipeline's
  to-do list (`contracts/tasks`), which agents tick off and grow as they go, naming whoever added a
  task after the plan, and the researcher can add one for an agent or leave it to the orchestrator.
  Above it float the decision an agent waits for (`review/components/DecisionCard`, the same claims
  and buttons as the review, folding to a pill) or the agent the researcher selected. Each is tied to
  its node by a thin line that runs behind the other nodes, and each sits on glass, so covering the
  list is fine. The list itself lies on a `veil`, a blurred band of the canvas that fades out at its
  right edge, so a node panned under it blurs away instead of colliding with the text. The `glass`
  class is Pollium's glass surface, the raised colour at 52% under a 20px blur with some saturation,
  and every floating container uses it, from these cards and the Messages panel to dialogs, the
  command picker, the graph's controls and the paper's comment cards.
  Messages floats alone on the right. Review decisions live in `review/utils/store`, so deciding on the
  graph or in Review is the same act, and the agent's node stops waiting once it is decided. Besides
  approving, sending back and rejecting, the researcher can let the agent decide on its own
  (`delegated`), and it reports what it chose.
- Anything that scrolls inside a floating card scrolls in HeroUI's `ScrollShadow` with the bar hidden,
  and a card's header and buttons stay outside it, so only the body moves.
- A new pipeline (`/pipelines/new`) is a stepper drawn like Apple's setup screens. Each screen asks
  one centred question, with a line under it only when the line adds something. Choices are soft
  filled cards that take a dark ring and a check when chosen, templates are tiles with their first
  page, limits and checkpoints are grouped lists with iOS switches (`Toggle`), and one wide Continue
  sits at the bottom. Back and the step dots sit on top, and the finished dots jump back. The steps follow the kind (`stepsOf`). A frontier or methods
  pipeline asks for the area and its seed papers, the template, the machine and limits, and the
  checkpoints. A revision asks for the project and skips the template, because the paper already has
  one. The last step lays the plan out with a link back to each part. Coming from a chat or with
  `?kind=` skips the first step.
- The novelty dossier opens in a side sheet (`DossierSheet`). Links from a review into a pipeline
  carry `backTo(...)` state, so the breadcrumb and the sidebar lead back to that review item.
- **Data is sample data in `src/mock/`.** Each file exports typed fixtures and the lookups pages use
  (`pipelineById`, `agentsOf`, `messagesOf`…). When the api lands, a page swaps a lookup for
  `useQuery(<domain>Routes.<endpoint>)` and the fixture file goes away; the components already take
  contract types. Copy written in fixtures follows `craft/writing.md`, because it is what the product
  says the agents write.
- `useReplay` reveals scripted messages over time so the fleet looks alive in a demo. It is the stand-in
  for `useChannel` on the api's `/live` gateway and goes with the mocks.
- The fleet graph is `@xyflow/react` drawn on a grid. Each agent takes a `lane` and a `row` in the
  fixtures, and `utils/routing.ts` turns those slots into positions and orthogonal paths. A path runs
  only through the corridors between lanes and the gaps between rows, and wires that share a corridor
  get their own track. Messages fold into one edge per pair of agents, with an arrow at each end that
  receives. The last few messages run a dot along their edge, planned agents are dashed, and selecting
  an agent dims every edge it is not on. Live edges and their dots take `--series` and a moving dash, and
  an agent's status is coloured text, with only a soft amber border on the one waiting for the
  researcher. A tally under the graph counts agents by status. xyflow 13 reads `fitView` padding as pixels,
  not as a fraction.
- The workspace tab frames `VITE_WORKSPACE_URL`, by default the code-server from `pnpm infra`.
- The Terminals tab is a grid of every terminal the agents have open, one or more per agent
  (`contracts/terminals`, `modules/terminals`). Tiles follow Vercel's Geist terminal theme
  (vercel.com/geist/terminal): the `--term-*` tokens hold its light field (#fbfbfa) and pure black
  dark field with its text levels and accents, the output is set in Geist Mono (the one exception to
  Inter, so columns line up), the working directory sits above a ▲ prompt that turns red when the
  command fails, and success, warning and error lines carry ✔, ▲ and ✖. The output follows new lines
  unless the researcher has scrolled up. The tab is a whiteboard like a desktop: each terminal is a
  window that drags by its title bar, resizes from its corner, comes to the front when touched and
  fills the board on a double click. Windows start tiled, Tidy up tiles them again, and positions are
  kept per pipeline in `science.terminals.<id>`. Below 48rem they stack in a column. Chips filter by
  agent and `?agent=` preselects one (the agent panel in the fleet links there). In the mock, `feedOf` generates live output from a seed per tick, LAMMPS thermo rows for
  the experimenters and per-snapshot accuracies for the analyst.
- The Paper tab is a LaTeX editor laid out like Overleaf, in `modules/paper`. Files sit on the left,
  Monaco in the middle and the compiled PDF always on the right, drawn with pdf.js under a toolbar
  with the page you are on, zoom out and in, fit to width and download. A divider between source and
  PDF drags to any split from a quarter to seven tenths (`science.paper.split`), and it stops before
  the editor gets too narrow. Review toggles the fleet's comments, which float on glass over the left
  edge of the PDF, each level with its lines and tied to them by a thin line across the divider. A
  figure's comments stack at the top when that figure is previewed. A resolved comment shrinks to a
  pill with Undo, and a click on the PDF closes the open card. Review is on by default on wide screens
  when there are comments, and the same button hides them all.
- Limits in a new pipeline each have a switch (`shared/components/Switch`, the one inside `Toggle`).
  Off reads "No limit", and the plan says so. The paper compiles as you type
  after a short pause, or only on ⌘S when the menu beside Compile says so (`science.paper.auto`).
  `paper/utils/monaco` loads only the editor core, the contributions it needs and the Python and
  Markdown grammars, registers Monarch grammars for LaTeX and BibTeX, and defines a light and a dark
  theme from the tokens, following the `dark` class on the root. Each file is a Monaco model, so undo
  history and scroll survive switching files, and the chunk loads only with the tab. Edits save themselves, and ⌘S or Compile runs latexmk and reloads the
  preview, with each error linked to its line. In dev the files come from `/workspace-api`, a middleware
  in `vite.config.ts` that maps a pipeline to a folder under `deploy/workspace/` (`demo` for
  ptm-thermal, `revision` for wre-revision) and runs `latexmk` in `science-workspace:dev` with no
  network. It refuses paths outside the folder, hidden files and `build/`. A comment names a file and a
  span of lines. Its lines carry a tracked decoration (`utils/remarks`) that follows edits, its card
  sits level with them and a thin line with a dot ties the two, as in Pollium's viewer. A card opens on click. Apply replaces the lines with
  the suggested rewrite one sentence per line, and Undo puts them back. Proposals that are not a
  rewrite go back to the fleet. Testing the tab writes to those folders, so restore them before
  committing.
- The composer floating over the source is Home's, with attachments and the model, and asks the
  writer to change the selected lines or the paragraph under the cursor. ⌘I focuses it (⌘K belongs to
  search). `paper/utils/writer` holds
  the prompt, which sends the whole file for context, states the writing standard as moves with a
  sentence-length band and one anchor paragraph, and forbids new numbers, results and citations. The
  reply streams into a view zone under the passage as a word diff (`utils/diff`, `utils/proposal`),
  and the document changes only on Accept (⌘↵). Discard or Esc drops it, and ⌘Z undoes an accepted edit.
- Paper figures are SVGs in `public/figures/`, drawn with `craft/figkit.py` from the scripts in
  `scripts/figures/`. Each script also writes the PDF its workspace paper includes, and `fig1.py` the
  one the template previews use.
- Template previews in `public/templates/` are the first two pages of the sample paper built with each
  real template. Regenerate them after changing a template (see `AGENTS.md`).
- Home asks what the researcher wants to research above Pollium's composer. Below it the layout is
  Science's own, in the manner of Cloudflare's dashboard. Three columns of rows list open pipelines,
  what waits for review and the places opened recently (`app/navigation/recents`, kept in
  `science.recents`). A banner with a grained gradient carries the newest review item. Analytics close
  the page, with cards for six metrics over 24 hours or 7 days from `mock/analytics`.
- Charts are `home/components/TrendChart`, one series in `--series` (the dataviz skill's validated
  blue for each mode), a 2px line over a 10% wash, hairline gridlines, a crosshair and tooltip on
  hover and a screen-reader table. A metric with nothing to plot shows a faint wave and "No data".
- Sending from Home opens a chat (`modules/chats`, `/chats/:id`), Pollium's chat aimed at starting a
  pipeline. The lead works in a loop of tool calls through the gateway (`chats/utils/tools.ts`). It
  searches the literature through Brave, reads the researcher's pipelines, machines and templates from
  the same lookups the pages use, and answers once it has what it needs, citing only what a search
  returned. Every call lands in the turn's `work` (`WorkStep` in `contracts/chats`) and shows as
  Pollium's work trace, a line that names what is running with a step count and the seconds, folding
  into a summary such as "Worked through 6 steps · Ran 3 searches, Checked your machines" that opens on
  a timeline with each search's sources. The gateway does not return the model's reasoning, so the
  trace shows only real calls and the text the model wrote between them, and "Thinking" only while a
  request is in flight. Chats stored before `work` existed load with their one search as a step. When the
  plan is clear the lead ends a reply with a fenced `pipeline` block (`PipelineDraft` in
  `contracts/chats`), which the page hides and turns into a card. Starting the pipeline opens
  `/pipelines/new?chat=` filled from that draft, and the whole conversation, its files and its sources
  go to the fleet as context. Chats live in `localStorage` (`science.chats`) until the api stores them.
- **Chats talk to the real gateway.** The Vite dev server proxies `^/gateway/` to `GATEWAY_URL` (a bare `/gateway` prefix would also swallow the `/gateways` page) and adds
  `GATEWAY_KEY` from the root `.env` on the way out, so the key never reaches the browser. Without a
  key, replies fail with a retry. JSON from the gateway is parsed with typia through `parsed`, which
  turns a malformed chunk into `null` instead of an exception.
- `shared/components/Composer` is Pollium's composer, a tinted field that grows, an attach button, an
  optional pill (`choice`) for the model or the recipient and a send button that appears with text. It
  is the only text box that talks to an agent. Given `intents`, it takes Pollium's slash commands. A
  `/` opens a picker of the pipeline kinds and, when the choice carries a `command`, "Choose the
  model", which lists the models in the same picker. The + becomes a menu with Add files and the kinds,
  and a chosen kind sits in the field as a token that Backspace removes. The turn carries the kind as
  `intent`, and the lead's prompt steers toward that kind of pipeline (`INTENT_PROMPT`).

- A review shows what is being approved before asking. The paper is drawn from its draft, a question
  from the chosen candidate, a figure from its SVG. The researcher signs off each claim, and the
  decision card asks one question per kind (`review/utils/decision`) and names what approving does.

Gates before calling a change done: `pnpm --filter @science/web typecheck`, `lint`, `build`, and the
pages you touched seen in a browser in light and dark, at desktop and phone width.
