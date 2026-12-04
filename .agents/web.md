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
- The sidebar works as Pollium's does. Inside `/pipelines/:id` the app's places give way to the
  pipeline's own sections (`PipelinePanel`, built from `sectionsOf` in `pipelines/utils/tabs.ts`), under
  a link back to every pipeline. Both panels share one grid cell and cross-fade, so the incoming panel
  waits for the outgoing one to leave. A section is `?tab=` on the pipeline's url, and phones get the
  same sections as a tab row.
- Rows are one line with no markers in front of them, and ages are compact (`elapsed`: `6m`, `2h`).
  Stat tiles carry a label and a number, nothing under them. Pipelines have no colour of their own.
- A pipeline shows its question, kind and stage once, in the header of the fleet tab. The stage track
  names only the current stage, coloured by the pipeline's status, and the bar on top carries the
  status and Pause. The workspace tab is the editor alone, with the machine it runs on as a link to
  open it in a tab. Agents talk in the message panel beside the graph, oldest first, and the researcher
  writes to the lead from the box under it. Literature opens on the chosen question and its novelty
  dossier, with the questions that were set aside folded into rows.
- `Dialog` opens centred or, with `placement='right'`, as a side panel (Gateways' model for each role).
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
  an agent dims every edge it is not on. xyflow 13 reads `fitView` padding as pixels, not as a fraction.
- The workspace tab frames `VITE_WORKSPACE_URL`, by default the code-server from `pnpm infra`.
- Paper figures are SVGs in `public/figures/`, drawn with `craft/figkit.py` from the scripts in
  `scripts/figures/`; `fig1.py` also writes the PDF the template previews use.
- Template previews in `public/templates/` are the first two pages of the sample paper built with each
  real template. Regenerate them after changing a template (see `AGENTS.md`).
- Home opens on `Spotlight`, which rotates every 6.5 s through what the product does, one slide per
  feature, each with its own grained backdrop and a preview card. A slide is a title and a link, and the
  title alone has to carry the message. Hovering or focusing the carousel holds the slide.

Gates before calling a change done: `pnpm --filter @science/web typecheck`, `lint`, `build`, and the
pages you touched seen in a browser in light and dark, at desktop and phone width.
