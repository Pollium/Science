# The web

`packages/apps/web` is the console, React 19 + Vite + HeroUI + Tailwind 4 on `@pollium/readable-react`
(its guide ships at `node_modules/@pollium/readable-react/AGENTS.md`). Its look is Omni's console: an
inset panel on a grey side, Inter at 13 px, one accent, tokens in `src/assets/styles/index.css`
(`side`, `panel`, `band`, `raised`, `line`, `hover`, `pressed`, `faint`, plus `paper`/`ink` for rendered
papers and `live`/`wait`/`stop` for status).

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
  `scripts/figures/`.

Gates before calling a change done: `pnpm --filter @science/web typecheck`, `lint`, `build`, and the
pages you touched seen in a browser in light and dark, at desktop and phone width.
