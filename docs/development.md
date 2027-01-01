# Development

## Blood workspace

`app/` contains the Adria client. `kit/` is a reusable Blood library shared by the desktop and browser builds. `examples/counter/` is a standalone desktop app that depends on Kit and Blood UI. Run `make counter` then `./counter` on Linux, or `blood run counter.main` on macOS and Windows.

```blood
let w = kit.mount(kit.column([
    kit.text("Count: {count}").size("title"),
    kit.button("Add one").primary().on_click(kit.increment("count"))
]).gap(8.0))
```

Retain `w` in application state. Draw with `w.view(width,mut v)` and handle `.Act(_,action)` with `kit.apply(mut w.state,action)`. See `kit/README.md` for more events and integration details. `blood test kit` exercises the constructors and renderer independently.

## Portable packages

`kitmodel` owns the fluent constructors, binding edits and action checks.
`scene` depends on it to decode saved scenes, validate component trees and
hydrate page defaults. Both packages build without Blood UI. Run
`node scripts/check-kitmodel.mjs` with `wasm-ld` available to check both
native and WASM targets. `app/board.blood` mounts validated scene data in
`kit.Widget` and writes snapshots. Add drawing and platform gestures in
`kit`, then translate events in `app/components.blood`.

## How a scene reaches the screen

1. `main.blood` selects the CLI mode. `feed.blood` reads a local scene or watches a producer. `author.blood` serves MCP. Inspect the standalone component catalog with `./adria guide components`.
2. `scene/board.blood` validates the document and bindings. `kitmodel/primitives.blood` lists the component names shared by the SDK, MCP and the documentation. The original JSON for each supplied view is kept for serialization.
3. `space.blood` manages the camera and placement. `dashboard.blood` switches between the spatial view and focused content. `app/components.blood` maps Kit events into Adria messages. `kit/components.blood` dispatches to specialized renderers. `kit/design.blood` holds appearance tokens. `app/package.blood` selects the platform bridge for window geometry, native panels and gallery launching: `pinch.m`, `linux.c` or `windows.c`.
4. Input updates local bindings or dispatches an action. `scripts.blood` exchanges JSON with a separate `adria --worker` process for script actions. The host validates returned updates before installing them. See [runtime boundaries](scripting.md).

## Choosing between Kit and a JavaScript recipe

The catalog has 113 native names. Keep existing document formats readable.
For a new control, check whether its interaction already exists in Kit before
adding another native name. These are the boundaries for each family:

| Family | Keep in Kit | Compose in the SDK |
| --- | --- | --- |
| Layout | Measurement, wrapping, clipping, scrolling, split grips, sticky regions | Dashboards, master/detail pages, settings and toolbars |
| Text and indicators | Text shaping, symbols, color, progress and image drawing | KPI panels, status summaries, avatar groups and notices |
| Actions and navigation | Focus, menus, shortcuts, overlays, dismissal, selection | Wizards, breadcrumbs, routes and command palettes |
| Inputs and pickers | Editing, selection, keyboard input, date grids and range gestures | Form rules, date presets, search fields and repeated inputs |
| Documents and media | Host file access, playback, editor selection, maps and attachments | Document browsers, upload panels and comparison workflows |
| Tables and lists | Row virtualization, cell sizing, resizing, drag capture and hit testing | Resource tables, row actions, card layouts, filtering and move policies |
| Charts and drawing | Paths, scales, clipping, pointer interaction and animation | Legends, metric selectors, chart panels and report layouts |

For example, Planner nests virtual `ui.sortable` lists inside a horizontal
sortable. It sends one display template per populated lane and string rows.
Kit fills visible cards and the drag preview. Clicks resolve against the
original JavaScript records. Roadmap uses `ui.kanban`, the compact bound-list recipe.
Both use `scroll_lists` for layout and `drag_card` for clicks and drops.
The compact format avoids creating one component per task. For custom lists,
JavaScript resolves the four positions sent on drop against the rendered
records. A handler can reorder a bound array or run a database operation.
Scroll offsets and drag previews stay local to the client.

## ACP sessions

Keep the example in `server.blood` and the playground sources aligned with the fluent API for all components. Page code chains modifiers on builders, passes children directly or as one array, and returns a component or `ui.page().detail(node)`. The SDK converts the result into snapshot JSON for validation and rendering. Keep fixtures and native patches in that [snapshot format](schema.md).

`agent.blood` starts the selected ACP v1 agent in a temporary directory and supplies Adria's stdio MCP server in `session/new`. It keeps the process open across prompts, parses `session/update` events, handles one-time permission requests and reloads saved revisions through `storage.blood`. Stop, Escape and the ten-minute timeout send `session/cancel`. If the agent fails to respond within two seconds, Adria ends the process. Completed edits stay saved.

If generation cannot start, check that the selected ACP command is on PATH for the process launching Adria. Check the agent's sign-in and default model. If the layout is invalid, the previous board stays visible. Inspect a widget with ⌘I and try a smaller update targeting one ID.

## Checks

On Windows, run `npm ci` and `npm run test:windows` from the repository root with Blood 0.0.30.

On macOS and Linux, with Node 24.2+ and the [native prerequisites](index.md):

```sh
npm ci
make test
make frames
```

`make test` builds Adria, runs Blood tests, checks and lint, runs protocol and producer tests and validates the shipped scenes. `make frames` uses ffmpeg and headless Metal to capture the galleries and scripted interactions in `examples/frames/`.

`make deps` stages the pinned worker packages in `.adria-build/runtime` before fetching Blood dependencies. Run `make` after editing the worker template, SDK, context or normalizer. Run `npm run examples` to regenerate the application scenes. Node supports development and the optional HTTP producer. The native app and worker run without it.

## Live development

After `make` and `npm ci`, create a page and a reusable component:

```sh
npm run studio -- new Contacts.js
npm run studio -- component Summary.js
npm run studio -- dev Contacts.js Summary.js
```

In `Contacts.js`, add `Summary({ title: "Customers" }),` inside the
`ui.column(...)` call and save. Studio watches the page, migrations, optional `.schema.json` file
and each named component. Syntax diagnostics include
the filename and location. Adria compiles and validates the result before
updating the window. A failed edit leaves the last working scene visible.
A successful reload reads the initial state again, discarding transient edits.

Each component file declares a single named function, for example:

```js
function Summary({ title }, { ui, literal }) {
  return ui.card(ui.text(literal(title)).size("title")).pad(16)
}
```

The launcher inserts the supplied functions inside the page as `ui.component`
factories. Each receives props and `{ ui, state, literal, db, notify }` and returns a
normal builder. Use explicit, unique keys on repeated interactive elements.
No JavaScript imports or filesystem APIs are added to PsychoScript.

To distribute a standalone page and its optional schema, run:

```sh
npm run studio -- build Combined.js Contacts.js Summary.js
./adria --page Combined.js
```

To persist records, create a workspace directory once and reopen it.
Studio calls the native `--init-workspace` command, which refuses to overwrite existing outputs.

```sh
npm run studio -- workspace team examples/crm.js examples/planner.js examples/insights.js
./adria --workspace team
```

`app/storage.blood` uses Blood's `bsqlite` package. `app_state(id, state)`
holds UI state and `workspace.revision` detects stale Adria writers.
`app/database.blood` scopes tables to the current app and tracks their
definitions in `adria_migrations`. The separate `adria_migration_runs`
table tracks completed filenames per app in execution order. The worker
restores the catalog before invoking only pending migrations.
See [application tables](recipes.md#recipes-and-templates-customer-accounts-application-tables).
Only the native host runs SQL. During a render the worker can request up to
32 operations. The host previews them in transactions that roll back and
replays the function with the results. Keep render and migration functions
deterministic. Autosave commits the validated writes and UI state together.
The desktop, server and standalone showcase supply the catalog with the first request for linked
migrations. They batch recent read queries again after the first insert,
update or delete in an action, using the same transaction as the write.
Native and browser page workers keep up to four compiled scripts keyed by exact source.
Every execution starts a fresh VM, including patch validation.
Adria journals pending file changes in `.adria-pending`. After an interrupted
save, it uses the committed SQLite revision to recover source, defaults and layout.

## Icons

`npm run icons` converts the pinned Lucide package to `kit/lucide.blood`.
The native and WebAssembly builds use this checked-in data. Regenerate
it and the bundled license after upgrading `lucide-static`. Use
`node scripts/lucide.mjs --check` to check for drift.

## Checks and releases

`make test` runs the native and SDK suites. `npm run bench:fluent` measures
worker round trips for pages up to 509 nodes and a 100-record table. Use
`npm run docs:refresh` and `npm run demo:build` to build both browser targets.
After `npx playwright install chromium`, run `npm run test:visual` on Linux.

Build with `make`, then run the performance checks separately on an idle machine.
Each uses a temporary workspace. Pass `-- /absolute/path/to/adria 10` to
select another binary and sample count. Keep `examples/` beside the executable.

| Command | Measurement |
| --- | --- |
| `npm run bench:native` | Process start through compiled JSON for Counter, CRM, the showcase and a saved workspace |
| `npm run bench:server` | Loopback request through JSON decoding, including action validation and persistence |
| `npm run bench:engine` | Host request latency and process launches for single and concurrent reads and workspace snapshots |
Set `ADRIA_CHROMIUM` to use an installed browser instead. Review diffs in
`test-results/` before updating baselines with `npm run test:visual -- --update-snapshots`.
Linux screenshot tests use Liberation Sans via `web/visual/fonts.conf`.
Playwright installs `fonts-liberation` with `--with-deps` on Ubuntu.

To compare generated boards, create an empty output directory and run:

```sh
ADRIA_MODEL=provider/model ADRIA_BENCH_OUT=./results node scripts/benchmark-agents.mjs kanban custom
ADRIA_BENCH_REPLAY=./results node scripts/benchmark-agents.mjs kanban custom
```

The first command sends two paid-model prompts through ACP and Adria's
authoring MCP in disposable workspaces. It saves generated sources and
compiled snapshots. The second replays snapshots without an agent. Both
use a local read-only fixture of 180 issues and check initial coverage,
search, details, card moves and column order. These checks expect the
fixture titles in the rendered cards and the first input to search them.
Use the tool trace and saved sources to investigate failures.

Run additional workflows, then replay their saved source in fresh
workspaces without model calls:

```sh
cases="stock invoice inbox approval contacts directory report draft recovery monitor"
ADRIA_MODEL=provider/model ADRIA_BENCH_OUT=./results node scripts/benchmark-agents.mjs $cases
ADRIA_BENCH_REPLAY=./results ADRIA_BENCH_OUT=./review node scripts/benchmark-agents.mjs $cases
```

The evaluator drives the local workspace server using rendered controls:

| Case | Checks |
| --- | --- |
| stock | SQLite seeds, selling to zero, restocking, restart |
| invoice | Fractional hours, half-cent tax, invalid inputs, clearing |
| inbox | 240 tickets, case-insensitive search, drawer identity, empty results, changed data on refresh |
| approval | Confirmation, zero unconfirmed writes, business failure, retry payload, restart |
| contacts | Linked editor, SQLite creation, edit, restart, confirmed deletion |
| directory | Master-detail selection, switching records and reopening |
| report | Read-only shared data in two apps; change owner rows and reopen |
| draft | Edit an existing app, preserve unsaved text and other state, exercise old and new actions |
| recovery | Missing connection, HTTP 503, retry after service recovery, manual refresh |
| monitor | Background schedule, changed response and server notification via SSE after a ten-second interval |

Select individual cases by name. The monitor waits up to 18 seconds for
a server event without issuing a page action. It does not test desktop OS
notification delivery. Replay of draft applies the saved code to a fresh
copy of the starting draft; only live generation checks the original edit.

The studio suite creates ten apps, then requests 20 edits per app in the
same session. Run one case or the whole suite:

```sh
cases="studio-linear studio-github studio-wallet studio-clients studio-projects studio-support studio-warehouse studio-agenda studio-library studio-operations"
ADRIA_MODEL=provider/model ADRIA_BENCH_OUT=./studio node scripts/benchmark-agents.mjs $cases
ADRIA_BENCH_REPLAY=./studio ADRIA_BENCH_OUT=./review node scripts/benchmark-agents.mjs $cases
```

Set `ADRIA_STUDIO_TURNS=1` for initial generation only. To start a fresh
ACP session with that generation restored, set `ADRIA_STUDIO_BASE=./studio`
and choose a new output directory. Set `ADRIA_STUDIO_RESTORE=16` to replay
the first 16 snapshots in sequence and request the final five edits. Each
replayed turn is marked `restored`. The new session has no previous chat.
Replay uses saved source and migrations with a local HTTP fixture. Each
case saves a note through the app's own action, leaves a draft, and checks
both after edits. Later checks cover search, empty results, favorites,
linked pages, offline notes, domain flags, filtering and selective undo. Review the domain workflows
and visual quality separately using the per-turn sources, 390 and 1280
point screenshots, layout reports and first/last light page captures.
Keep these local: live runs may consume substantial model tokens.

#### Studio baseline, 2026-12-28

OpenCode ACP with `openai/gpt-6.3-astra-fast` generated each app against
32 local records. Fresh ACP sessions restored the initial snapshot for
edits 1–15 and the full 16-snapshot history for edits 16–20. This tests
continuity through saved apps; it does not measure a single 21-turn chat.
The original generation times include review, including failed reviews.
Seven apps initially rejected opaque keys. The CRM also exposed a flaw in
the evaluator's direct SQL seed and a data-dependent mount failure.

After fixes, offline replay passed 2,870 assertions across 210 snapshots.
The CRM replay includes the timestamp fix in `295188e`; the other nine
used `5735532`. Mount times below are individual Linux `audit_app` samples
on the last edit. They include the offline script mount and exclude display
and network latency. Warnings are potential wrapping, including intentional
stacking. The label audit returned no suggestions on the final views.

| App | Initial seconds | Warnings 390 / 1280 | Mount ms 390 / 1280 |
| --- | ---: | ---: | ---: |
| Agenda | 128 | 0 / 0 | 103 / 102 |
| Clients | 178 | 1 / 0 | 136 / 136 |
| GitHub | 145 | 2 / 0 | 88 / 88 |
| Library | 188 | 1 / 0 | 129 / 138 |
| Linear | 119 | 0 / 0 | 66 / 79 |
| Operations | 97 | 4 / 1 | 95 / 89 |
| Projects | 147 | 1 / 0 | 85 / 94 |
| Support | 122 | 0 / 0 | 133 / 148 |
| Wallet | 118 | 2 / 0 | 104 / 98 |
| Warehouse | 162 | 1 / 0 | 96 / 74 |

Review the Operations grid and the phone layouts first. In the screenshots,
the finance summary pushes the transaction list below the first phone
viewport, while the review queue and operations dashboard devote several
rows to filters. The assertions cover shared workflows. Runs under concurrent load also
hit intermittent VM timeouts; passing replay alone does not establish
responsiveness under load.

Run the additional domain probes against the saved final snapshots:

```sh
node scripts/benchmark-domains.mjs ./studio
node scripts/benchmark-domains.mjs ./studio studio-clients studio-agenda
```

`coldMountMicros` measures the first saved-page probe after creation.
`layouts[width].mountMicros` measures a repeat mount after the workflow
checks. The MCP process remembers up to 16 short read queries for the last
mounted app and revision. It runs them again in the catalog transaction,
with a 24 KiB combined query and result limit. No result rows persist
between calls. A different filter can require additional worker exchanges.
In one Linux run the ten cold mounts had a median of 76 ms and the twenty
repeat mounts at 390 and 1280 points had a median of 48 ms. These are
offline authoring timings; they exclude painting and network requests.

To exercise a targeted responsive repair on the baseline Wallet app:

```sh
ADRIA_REPAIR_OUT=./repair node scripts/benchmark-domains.mjs ./studio studio-wallet
```

The probe checks for the below-viewport hint, previews an edit on a
disposable copy, then folds the optional charts on phones and lets the
two KPIs share a row. It compares desktop PNGs byte for byte, checks
the empty and error states, reruns the import probes and writes the
candidate source and screenshots to the output directory. The input
history stays unchanged. This edit depends on the recorded source.

These probes use the December baseline's callback keys and bindings. Check
`render_app` before interpreting a missing callback in a different generation.
Each app opens in a fresh workspace without external grants. The probes check
card moves, marking PRs reviewed, CSV imports and invalid precision, linked
contacts and invalid email, milestone dependency enforcement, replies and
resolution, receipts and overselling, recurring dates, version saving and the
restore confirmation, and incident acknowledgment. They verify state and
revision after rollback. Confirmation itself stays with the user.

`journey` sends six consecutive prompts in one ACP session. Each turn
checks a CRM against an unsaved draft, an extra database row, an unrelated
Counter and the previous migrations. The sequence adds contacts, imports
companies, changes layout, adds a fixture integration and requests a
source-level revert. This last turn tests the agent's edit, not desktop
checkpoint restore. Replay re-applies each saved source through MCP.

Reports include individual checks, timings and layout warnings at 420 and
1080 pixels. Review PNGs separately. Screenshots disable external tools.
For the inbox, the evaluator tries synthetic `tickets` query results and
reports `preview: "offline"` if it cannot populate the view. A failed selector may
mean a different control or label was used; inspect the source before
attributing the failure to the app. Keep output directories private.

### Compare benchmark runs

Use a separate directory per model, ACP command and run. Set `ADRIA_ACP`
to a JSON argument array (default `["opencode","acp"]`). The adapter must
accept an MCP server on session creation and expose a model configuration
option. Use trusted harnesses with their own sandbox. The client declines
permission requests; only OpenCode gets a generated permissions file.

```sh
ADRIA_DASHBOARD=Benchmarks.js node scripts/benchmark-dashboard.mjs results review > summary.json
./adria --page Benchmarks.js
```

The dashboard compares up to 100 `*.report.json` files, ordered by directory
argument and filename. It includes only summary data. Filter by run, model,
harness or case. Compare generation and offline replay separately. The
preservation and safeguards columns count relevant assertions that ran;
missing checks are unscored. A passed check does not establish full security
or accessibility. Review the screenshots for visual quality.

Optional `ADRIA_BENCH_RATES` maps model IDs to USD per million tokens, e.g.
`{"example/model":{"inputTokens":1,"outputTokens":4,"cachedReadTokens":0.1}}`.
Use the provider's accounting conventions. Only listed categories contribute.
Absent rates or missing usage leave cost unknown. Timing includes evaluation.

In the December 28 CRM trial, OpenCode used 65 calls (3 failures, 8,902 output
tokens) with `openai/gpt-6.3-astra` and 68 calls (1 failure, 7,888 output tokens)
with `openai/gpt-6.2-sol`. The original scoring required a particular foreign
key name and split component. After correcting those assumptions both saved
sequences passed 61/61 replay checks. Each had three narrow-screen wrap
warnings across twelve views. This is one run per model.

GitHub Actions builds Linux, macOS and Windows. After the Linux and macOS
jobs pass on `main`, **Native and web** publishes the [documentation](https://dbpolito.github.io/adria/)
to GitHub Pages. To check the project path locally, run `npm run docs:refresh`
then `npm run docs:pages`. This builds and tests the standalone canvas,
then copies it to `site-pages/demo/`. GitHub Pages serves the [demo](https://dbpolito.github.io/adria/demo/)
and documentation from the same static artifact. No Adria server is required.

After `npm run demo:build`, run `npm run bench:demo` to measure the canvas,
Accounts CRM, and the first and repeat opens of New account. Each of five
runs launches fresh Chromium with software rendering. Times are milliseconds
to the frame after the target control appears. The local server delays each
gzip response independently (`RTT_MS=60 MBPS=10` by default); it does not
simulate shared bandwidth. Set `IDLE_MS=1000` to count label repaints during
one idle second before opening CRM. To measure a live site instead, use
`npm run bench:demo -- https://dbpolito.github.io/adria/demo/ 5`.

To enable separate Cloudflare publishing on pushes
to `main`, configure the `production` environment with `CLOUDFLARE_ACCOUNT_ID`
and a scoped `CLOUDFLARE_API_TOKEN`, and set the repository variable
`ADRIA_DEPLOY` to `true`. The publishing job uses the tested Linux artifacts
and deploys only the `adria` documentation Worker. Windows runs separately.

Keep released constructors and modifier names working. When replacing an API,
document the replacement, add a compatibility test and retain the old method
through the next major version. Register modifiers in `scripts/modifiers.js`,
describe them in `scripts/modifier-help.js` and keep composed page helpers in
`scripts/recipes.js`. The recipes guide is generated from `scripts/recipes.md`
and the matching pages under `examples/`.

## Liquid Glass design system

Choose a material by the component's role. Kit owns the material, interaction
states and radii. Apps supply content and semantic colors. Use `kit/material.blood`
and `kit/design.blood` when adding a component so it inherits each appearance.

| Role | Material and behavior |
| --- | --- |
| Canvas and page | Use one continuous galaxy. Keep the violet pool at lower left and mint at upper right. Light mixes the same pools into pale paper. Bloody uses its red palette. Keep stars clear of labels and retain fog behind each constellation. |
| Widget, card, table | `card_frame` and `floating_card` use the same card layer. Pass geometry, selection and overlap to `FloatingCard`. Kit supplies the rim, tint and shadow, and masks lower labels where cards overlap. |
| Field, select, outline button | `control_glass` keeps the `.Field` bevel and layers an `.Inset` reflection on hover. Leave the center clear and preserve focus and validation borders. |
| Topbar | Draw the full canvas under `topbar_backdrop`. It uses `frosted_card` with a square edge and a gradient divider. `topbar_leading` reserves space for centered zoom. Keep the brand, divider and shared actions stationary; fade the title, zoom and breadcrumbs. Anchor hints below the bar. Metal blurs the live scene, browsers use backdrop filters and portable desktop builds blur the underlying glass panes. |
| Button and switch | `button_surface` resolves the variant for SDK controls and native actions. `button_frame` owns the click target, accessibility label and material. A fixed overlay can sample its primary pane above frost with `control_pane`. Ghost buttons keep a clear center on hover. Use `breadcrumb_segment` for every level, with no action on the current page. Use `icon_action` for icon-only actions, `toolbar_button` for text actions and `panel_button` inside a clipped glass panel. Switches use `.Active` when enabled. |
| Row or menu item | Use `row_finish` and `row_glass`. Hover reflects the two theme colors along the edge at 39% strength. Selection uses `.LitField` at 64% with a 5.5% key-color tint. Neither adds a shadow. In overlays, Kit draws the reflection locally. |
| Genesis and Notifications | `frosted_card` clips the shared card layer to the panel bounds. `CardFrost` controls radius, live blur, reflection opacity and tint for each rendering path. Place fixed or scrolling content above that layer so only the background blurs. |
| Menus and tooltips | Pass `PanelGlass` to Kit's anchored panels for the same `frosted_card` material. Center panels below their trigger, clamp to the viewport and flip above when space is tight. Tooltips measure the label with 12 points of horizontal padding and 8 vertically. Transient hints leave the underlying controls clickable. Select and dropdown rows share the ghost button rim and keep their hit targets fixed on hover. |
| Filled button groups | Each row shares the filled button's `Neutral` pane and `Inset` hover. Above frost, native `map_wallpaper` and browser `glassLayer` sample the pane at its final screen coordinates so the reflection stays sharp. |

Metal blurs the base scene and adds a translucent wallpaper reflection.
Linux blurs the glass panes below the panel before text is drawn. The browser
blurs the base canvas and inputs under the overlay. Hosts without glass use
`overlay_card` for legibility.

Review the same canvas, Controls and table in all three themes at narrow and
wide sizes. Check hover, pointer exit, keyboard focus, selection and open menus.
Open both panels over text, resize, then dismiss them. Check the first frame
on Metal and verify that the underlying controls still work after dismissal.

## Blood 0.0.30 runtime choices

`blood build` stages the target's dependencies automatically, including in
the isolated WASM worker and Kit model probe. Native manifests use `Ffi.links`
to share the capture source across targets. When bumping Blood, update both
workspace pins and lockfiles, the checksums in `.github/actions/setup-blood`
and the release notice checks in `scripts/release-notices.mjs`.

Native scroll regions use Blood's discrete wheel easing. The browser adapter
marks line and page deltas as notches when the surface captures scrolling.
Pixel input stays direct. Page deltas scale to the nested scroll region.
Inline previews keep synchronous scrolling so unconsumed events can reach
the containing page. Blood respects reduced motion when applying notches.

The native HTTP client explicitly selects `tls.Unaudited` to retain the
self-contained TLS implementation. Blood warns that this backend is
unaudited and unsuitable for production. The workspace grants filesystem
and network access to `tls.io` through `http` from the Blood registry.
SQLite now requires `.Random` on the package dependency. Adria does not use
SQL `random()` or `randomblob()` or expose host randomness to page scripts.

The MCP server keeps its 4 MiB message limit and validates structured tool
responses as objects before converting them to `mcp.JsonValue` for older clients.
The renderer uses `--wasm-stack-size 4194304` for nested layouts. Discard an
instance after an exception escapes a WASM export: even freeing a buffer can
trap again. A normal page validation error leaves the instance reusable.

`web/ui-web.mjs` adapts the upstream `window.js` and `host.js` modules at
build time. Each expected hook must occur exactly once. When updating Blood,
check whether upstream covers the behavior before adjusting a hook. Rebuild
with `make web` and test search shortcuts, modal focus, accessible field
labels, scene updates and glass rendering.

## Maintaining the docs

Install the Blood toolchain described in [Run Adria](index.md), Clang with WebAssembly support and a compatible `wasm-ld` (tested with LLVM 22 and LLD 23). Set `BLOOD_CC` and `BLOOD_WASM_LD` to explicit executable paths if needed. The first build fetches the pinned packages and PsychoScript source.

`glass/portable.c` implements the Adria Glass wallpaper and pane materials for Linux and the web. Linux renders glass at the window's physical resolution up to 4,194,304 pixels and uses the same renderer for software screenshots. At lower pixel densities it samples the rim four times per pixel. `web/build.mjs` compiles the compositor to WebAssembly and embeds it in `host.js`. A decorative canvas capped at 1600 × 1200 sits behind the WebGPU or Canvas 2D layers. Text and interactive elements retain their normal resolution. The Metal implementation lives in `glass/mac/`.

The browser reserves slots `0x80000000` through `0x80000007` for the backdrop. The low bits carry the same theme as `glass.Settings`: 3 for Dark, 4 for Bloody and 5 for Light. Higher slots identify panes, with the low three bits indicating the material (0 for a frosted overlay). Keep material numbers in sync with `kit/material.blood` and the surface wire format in `web/surface.txt` when updating Blood.

```sh
npm run docs
```

The development server listens on all IPv4 interfaces (`0.0.0.0`). Use it on a trusted network. From another device, open `http://<host-ip>:3000` using the port printed by docmd.

`npm run docs:build` creates a searchable web build in `site-web/` and an offline copy at `site/index.html`. For file URLs, `web/offline.mjs` embeds the catalog, shader, worker and both Wasm modules once in the shared preview HTML. docmd disables search on file URLs.

### How previews work

`node web/build.mjs` compiles the current Adria sources and `web/surface.txt` with Blood 0.0.30 and `ui.web`. It copies the locked browser host and WGSL shader and adds scene loading and state reporting. WebGPU renders shapes when available, with Canvas 2D fallback. `node scripts/build-worker.mjs --wasm` compiles the same PsychoScript interpreter, SDK and update validator as the desktop app using the workspace toolchain.

The editor runs one page in a dedicated browser worker. The worker reuses its Wasm instance across successful evaluations and discards it on failure. Each evaluation gets a fresh PsychoScript VM with a 32 MiB interpreter heap and a limit of 2,000,000 steps for a mount or 4,000,000 for a callback. The editor enforces a five-second worker deadline. Scripts cannot access the DOM, network or filesystem. Each example gets its initial state from the catalog. The generator embeds these values in the JavaScript `defaults` export. Invalid edits leave the last working preview available. The link example includes a read-only destination. Browser previews accept text for native panels, substitute text glyphs for system symbols and do not contact OpenCode.

`npm run docs:wasm` rebuilds both modules, verifies zero host imports, mounts every gallery page at 320, 420 and 660 pixels and checks text bounds, pointer events and worker callbacks. Use `node web/build.mjs --ui` or `node web/build.mjs --worker` to rebuild one module during development. The docs commands use `--if-needed` to skip compilation when the generated files are current.

Edit the landing page, schema and this guide directly in `docs/`. The component entries in `scripts/catalog.mjs` supply the descriptions, schema notes, starting state and detail nodes. `scripts/docs.mjs` checks catalog coverage against `kitmodel/primitives.blood`, writes the navigation, component pages, runnable PsychoScript and native fixtures, and imports the actions, scripting and data guides from README.md and APPLICATIONS.md.

### Sharing a component demo

Edit the entry in `scripts/catalog.mjs`, then run `npm run demos` after `make`. This regenerates the native gallery and the documentation together. The generator compiles each standalone script with its starting state to produce the first frame shown in the playground and the downloadable scene.

The Visual Gallery embeds `gallery_view` from `gallery.blood` on both platforms. `dashboard.blood` hosts it in the native window. `web/surface.txt` hosts it in the docs iframe, using `assets/live/gallery.json` compiled from the same showcase and report pages. Blood renders the grouped picker, navigation, demo and inspector together. The browser handles clipboard access and switches to the standalone editor on **Edit example**. Returning to the gallery restores its selection and live values.

The native gallery uses `examples/showcase.js` for navigation, rendering, the starting selection and each example’s reset values. `examples/gallery-sources.json` supplies the selected script and the names of the live fields shown in State. Use `./adria --gallery` to check the result. The web tests compare each rendered gallery example with its standalone page and compiled snapshot.

After changing a component, its documentation or the renderer, run:

```sh
make
npm run docs:refresh
```

This validates the native examples, refreshes the live catalog, runs the Wasm tests and builds both sites. Keep the Markdown, page sources, fixtures, catalog and preview sources in version control. The compiled modules, copied host code, generated sites and docmd cache are disposable.
