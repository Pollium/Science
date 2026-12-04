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
- **Data is sample data in `src/mock/`.** Each file exports typed fixtures and the lookups pages use
  (`pipelineById`, `agentsOf`, `messagesOf`…). When the api lands, a page swaps a lookup for
  `useQuery(<domain>Routes.<endpoint>)` and the fixture file goes away; the components already take
  contract types. Copy written in fixtures follows `craft/writing.md`, because it is what the product
  says the agents write.
- `useReplay` reveals scripted messages over time so the fleet looks alive in a demo. It is the stand-in
  for `useChannel` on the api's `/live` gateway and goes with the mocks.
- The fleet graph is `@xyflow/react`. Agents sit in lanes (`lane`, `row` in the fixtures, scaled by
  `LANE_WIDTH` and `ROW_HEIGHT`), edges are folded from messages, the last few animate, planned agents
  are dashed, and selecting an agent dims every edge it is not on.
- The workspace tab frames `VITE_WORKSPACE_URL`, by default the code-server from `pnpm infra`.
- Paper figures are SVGs in `public/figures/`, drawn with `craft/figkit.py` from the scripts in
  `scripts/figures/`; `fig1.py` also writes the PDF the template previews use.
- Template previews in `public/templates/` are the first two pages of the sample paper built with each
  real template. Regenerate them after changing a template (see `AGENTS.md`).
- Home opens on `Spotlight`, which rotates every 6.5 s through what waits for review, a live pipeline and
  a start prompt, each with its own backdrop; hovering or focusing it holds the slide.

Gates before calling a change done: `pnpm --filter @science/web typecheck`, `lint`, `build`, and the
pages you touched seen in a browser in light and dark, at desktop and phone width.
