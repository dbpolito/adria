# Adria desktop guide

[Run](#run) · [Linux](#linux) · [Windows](#windows) · [Write a page](#write-a-page) · [Connect a browser](#run-a-connected-workspace) · [Backups](#checkpoints-and-portable-workspaces) · [Examples](#explore-the-demo) · [Snapshot format](#native-snapshot-format)

## Build the demos and documentation

After `make` and `npm ci`, run `npm run demo:build` and serve `site-demo/` over HTTP.
The browser demo and `./adria --showcase` open the same six groups of 30 examples plus the Gallery tile. Changes
last until reload. Genesis and local file editing require the desktop app.

For native Blood apps, see the [UI kit](kit/README.md). Try the standalone
[counter](examples/counter/main.blood) without OpenCode or PsychoScript:
use `make counter` then `./counter` on Linux, or `blood run counter.main` on macOS and Windows.

Run `npm ci` and `npm run docs` for the local docmd site, or `npm run docs:build`
to open `site/index.html` offline. Both versions run the full catalog with Blood UI and
PsychoScript in WebAssembly. The first build needs a Wasm-capable compiler and linker.
See [maintaining the docs](docs/development.md).

## Run

Use Git, Node.js 24.2+ and Blood 0.0.30. For Windows, follow the [Windows instructions](#windows).
On macOS and Linux, install Make.
On macOS, use Apple Silicon, macOS 15+ and Xcode Command Line Tools with Apple Clang 17+.
On Linux, see the dependencies below.
To build and edit apps with [Genesis](MCP.md#genesis), install an ACP agent
such as OpenCode, Codex ACP, Claude Agent ACP or Gemini CLI. The application and
[PsychoScript worker](https://github.com/anomalyco/psychoscript/tree/dev/blood)
share the toolchain pinned in `workspace.blood`. From a trusted checkout:

```sh
blood toolchain install 0.0.30
./run.sh
```

On macOS and Linux, `./run.sh` rebuilds Adria when its inputs change.
Changes to example pages load directly.
Use `./run.sh --rebuild` to force a fresh build.
Other arguments go to Adria, for example
`./run.sh --page examples/projects.js`. Run `git pull` separately to update
the checkout.

Adria looks for bundled examples beside the executable or inside the macOS
bundle. A new `--workspace DIR` opens with an **Open Genesis** action and,
when the examples are installed, **Explore Gallery**. Running `adria` without
arguments seeds the default workspace with examples when available.

On macOS, `./run.sh` shows the Adria mark in the Dock. For Finder and
Applications, run `make mac-app` and copy `.adria-build/Adria.app` into
Applications. This locally signed bundle keeps its default workspace in
`~/Library/Application Support/Adria/Adria.workspace`.

On Linux, `make linux-launcher` installs a per-user application menu entry
and icon pointing to this checkout. Run it again if you move the checkout.
The original brand SVGs live in `docs/assets/brand`. To regenerate the
canvas mark and desktop icons, run `node scripts/brand.mjs` with
`rsvg-convert` installed.

### Linux

Use an x86-64 or ARM64 Linux desktop with Wayland or X11 and a working
Vulkan driver. Install Clang 19+ for C23 `#embed`, pkg-config, curl, unzip and
the GTK 3, Wayland, XKB, XCB RandR, HarfBuzz, FreeType and Fontconfig development files.
For example, on Arch Linux:

```sh
sudo pacman -S --needed clang pkgconf curl unzip gtk3 wayland libxkbcommon libxcb harfbuzz freetype2 fontconfig vulkan-icd-loader
```

Install the Vulkan driver for your GPU separately. `make` downloads and verifies
wgpu-native 29.0.1.1 under `.linux/`. Keep that directory with the checkout.
Use `make test` so Blood gets the same compiler and linker settings as the app.

Use Ctrl for the ⌘ shortcuts below and the mouse wheel to zoom.
Linux uses the default resize cursor and GTK
dialogs. Map coordinates, dates and formatted text are edited as text.
The file picker shares only filenames and has no built-in media preview.

### Windows

Windows support is experimental. Use x64 Windows 10 or 11 with Direct3D 12,
Git for Windows (including Bash), Node.js 24.2+, LLVM with `clang` and `lld-link`,
and Visual Studio Build Tools with the C++ desktop workload and Windows SDK.
Follow [Blood's Windows guide](https://github.com/anomalyco/blood/blob/v0.0.30/docs/windows-bootstrap.md)
to install 0.0.30.

From PowerShell in the repository root:

```powershell
npm ci
npm run build:windows
.\adria.exe
```

Run `npm run test:windows` to rebuild and test. Keep
`examples` beside `adria.exe` and launch from that directory. Use Ctrl for ⌘
shortcuts and the wheel to zoom. Windows uses native text and file dialogs,
with the same text fields and filename-only selection as Linux. Trackpad
pinch and media previews are unavailable.

### Write a page

Save this file and run `./adria --page counter.js`. Adria supplies the
optional `defaults` export as `initialState`. The page reads and updates
live values through `state`.

`counter.js`

```js
export default function Counter({ ui, state, initialState }) {
  return ui.column(
    ui.text(state.count).size("display"),
    ui.button("Increment").onClick(() => state.count = Math.min(100, state.count + 1)),
    ui.button("Reset").onClick(() => state.count = initialState.count)
  ).gap(12)
}

export const defaults = {"count": 0}
```

All 113 components use [fluent syntax](APPLICATIONS.md#fluent-syntax).
Pass the value or binding to the constructor and chain modifiers. Containers
accept children as separate arguments or one array. For a custom preview,
return `ui.page().title("Count").preview(ui.text(state.count)).detail(content)`,
where `content` is the column above.

One file opens directly. Pass several files to build a canvas:

```sh
./adria --page examples/counter.js examples/projects.js examples/settings.js
```

### Visual gallery

Open **Gallery** in the **Getting started** constellation in `--showcase`,
choose **Find app → Gallery**, or run `./adria --gallery`. The examples
open in the same window. Click the **Adria logo** or press Escape to return to your workspace
with the same zoom and layout. Use the arrows to move through
the catalog or jump to a component in the grouped menu. **Script** shows
the current example’s standalone source. Compare **Initial** with **State**
to see how interactions changed the example.
Edit each demo once in [the catalog](scripts/catalog.mjs). After `make`,
run `npm run demos` to regenerate the [native gallery](examples/showcase.js)
and [interactive documentation](docs/gallery.md) together.

Put `export const defaults = ` on its own line after the page function,
followed by a JSON object with quoted keys. An optional `name.schema.json`
can enforce types. For persistent records, see
[application tables](APPLICATIONS.md#application-tables).
See [separate page inputs](APPLICATIONS.md#separate-page-inputs).

`make` uses Node.js and Git to stage the pinned PsychoScript sources and
build one `adria` executable. Adria launches itself with `--worker` to run
scripts in a separate process. Building requires no `npm install`, and
running Adria requires no Node.js.
[MCP and REST](APPLICATIONS.md#connected-pages-desktop) are built into the
desktop executable. Open **⋯ → MCP servers** in the canvas toolbar to add servers, sign
in and manage access. New servers default to **All apps**. Choose **Selected
apps** to restrict a server. Try `./run.sh --showcase` to search **Microsoft
Learn** without an API key. Node is used at build time only.

### Group widgets

Choose **⋯ → Group apps** in the top bar, select widgets, optionally enter a
name, then click **Group (N)**. Drag the constellation title to move the
whole group, or drag one widget to reposition it within the group.
Clicking and resizing still work per widget. To change membership or ungroup,
choose **Group apps** and click a member first. Escape cancels.

Choose **⋯ → Arrange apps**, select widgets in order, then choose **Row**
or **Column**. The first selection stays in place. While dragging a widget,
dashed lines show when its center aligns with another widget.

On a saved local desktop canvas, **Lock** prevents moving or resizing the
selection, including through a group title. Select it again and choose
**Unlock** to move it. **Duplicate** copies one JavaScript app with its own
database tables. To bookmark your current position and zoom, use **⋯ →
Saved views**. Views and locks are stored in `.adria-views.json` in the
workspace folder and stay separate from app revisions.

### Run a connected workspace

```sh
make web
./adria web --workspace Team
```

This builds the WASM interface into the executable and opens a paired browser.
Use `./adria serve --workspace Team --port 4096` for a headless server or
`./adria desktop --workspace Team` for a native window with a managed server.
The [server guide](SERVER.md) covers additional clients, HTTPS, Docker,
systemd and the API. The public demo still runs entirely in the browser.

Connected apps can refresh while you work elsewhere in the workspace.
Use `{every:60, background:true, notify:true}` on a `query`, or set
`{cron:"0 9 * * 1-5", notify:true}` for weekday mornings at 09:00 UTC.
Use [`notify("Saved")`](APPLICATIONS.md#notifications) in a handler or
query loader to show a custom message. The bell shows the unread count and
opens the last 50 notifications in this window. Mark individual messages
read or unread, or choose **Mark all read**. Open **⋯ → MCP servers** to pause background
reads or enable desktop alerts for the session. In server mode schedules
continue after the browser closes, until the server exits.

When a remote MCP server returns HTTP 404 for an established session,
Adria reconnects and retries a read once if both sessions mark the tool
read-only and the arguments still match. Writes are never retried
automatically. Check the remote result before submitting again.

For saved workspaces, `ADRIA_QUERY_CACHE=1` allows queries with an explicit
`cacheFor` lifetime to reuse successful REST and remote MCP reads after a
restart. Results are stored unencrypted on the host. See [query cache
settings and limits](APPLICATIONS.md#keeping-successful-reads-across-restarts).

`make test` checks both modes. `make frames` uses ffmpeg
to export Metal captures under `examples/frames/` for visual review.

### Explore the built-in guide

The executable includes a guide you can read offline, even outside a workspace:

```sh
./adria guide                     # First page and workflow
./adria guide list                # Topic IDs and summaries
./adria guide components          # Constructors grouped by purpose
./adria guide ui.button           # Modifiers and a runnable example
./adria guide notifications       # Messages from actions and query loaders
./adria guide database --json     # Structured topic for scripts
./adria guide traps               # Common errors and fixes
```

Use `./adria guide skill` to see the instructions available to agents.
The [MCP guide tools](MCP.md#embedded-reference) use the same catalog.
Use [`test_workflow`](MCP.md) to check rendered values, bindings and
SQLite row counts across callbacks in a temporary copy of app state.

### Checkpoints and portable workspaces

Choose **Find app** or press ⌘P (Ctrl+P on Linux and Windows) from the
canvas or an open app. Search by title, app ID or group. Use ↑ and ↓ to
select a match, Enter to open it, or Escape to dismiss the palette.
In a desktop app, open Genesis and choose **Select element → Pick on page**.
Click a visible control to add its path to your prompt. Escape returns to
the element list, where you can also select children of composite controls.

The desktop MCP panel shows the last 12 background checks
in this session. “Checked” means the page ran; inspect its query errors
for the outcome of individual remote reads.

On a local saved canvas, open **⋯ → Backups** to create a checkpoint or
compare one of the latest 50 checkpoints with the current workspace.
**Restore a copy** writes a separate folder beside the original. Copy its
path and open it with `adria --workspace "PATH"`. The original stays open.
The panel is unavailable in the temporary showcase and connected clients.

Genesis saves a full checkpoint under `DIR/.adria-history/` before each
editable turn. Expand a tool summary in the chat to inspect individual calls.
**Changes** shows the latest source and layout differences.
**Undo turn** restores source, layout and bindings if no other writer
intervened. Applied migrations, database records and removed app directories
stay on disk. Remote actions cannot be undone. To recover records, open a
separate restored copy:

```sh
./adria --checkpoint Team before-import
./adria --diff-checkpoint Team before-import
./adria --restore-workspace Team/.adria-history/before-import Team-prior
./adria --backup-workspace Team Team-backup
./adria --restore-workspace Team-backup Team-recovered
./adria --workspace Team-recovered
./adria --export-template Team Team.json
./adria --import-workspace NewTeam Team.json
./adria --add-asset Team handbook.pdf ./handbook.pdf
./adria --export-bundle Team Team-bundle
./adria --extract-asset Team-bundle handbook.pdf ./copy.pdf
```

Use a new destination each time. Checkpoint names accept 1–100 ASCII letters,
digits, hyphens or underscores. The diff summarizes layout, source and binding
changes; it omits database rows and assets. Backups include SQLite, `apps`, `assets`
and the canvas manifest. They can contain personal data. Keep them private
and remove old checkpoints when no longer needed. They exclude connection
profiles and nested history. JavaScript templates include source, linked
pages, migrations, defaults and layout. Review code and seed data before
sharing. Live drafts, assets and existing database rows stay local.

Use **export-bundle** to include the full `assets/` directory with a
fresh workspace built from JavaScript defaults. Open the new directory
with `--workspace` to run its migrations. Review attachments before sharing.
Asset commands copy regular files under a simple `name.extension` and
refuse overwrites. Page code has no filesystem access.

Reopening a workspace completes interrupted file publication using
`.adria-pending` and the committed SQLite revision. Preserve that file
if recovery reports a conflicting manual edit.

### Let an agent edit the canvas

Run `./adria --mcp --workspace /absolute/path/to/team` as a local stdio
server in your agent. Open `./adria --workspace /absolute/path/to/team`
to see saved changes in the same canvas. The server also works with the
window closed. Add `--read-only` to omit editing tools.

See [MCP setup and tool reference](MCP.md) and the
[Adria authoring skill](.agents/skills/adria/SKILL.md).

### Icons

Use any [Lucide icon](https://lucide.dev/icons/) by its kebab-case name.
All 2,212 icons ship with the app and render offline on desktop and web.

```js
ui.button("Save").icon("lucide:save").onClick(save)
ui.button("Next").trailingIcon("lucide:arrow-right").onClick(next)
ui.iconButton("lucide:trash-2").label("Delete").onClick(remove)
ui.symbol("lucide:calendar-days").color("mint")
```

Use `lucide:` to always select the vector version. Bare names such as `save`
also work. Existing short glyphs such as `plus` keep their original appearance.
See the [Lucide and Feather licenses](docs/assets/live/LUCIDE.txt).

### Explore the demo

On first launch `./adria` creates `Adria.workspace/` with all 30 examples.
Later launches reopen your copy. Use `./adria --showcase` to preview the
current checkout's examples in six constellations. Each launch creates a fresh
temporary workspace. Try **Genesis** to edit an example or create an app.
Closing the window removes the temporary workspace, including its SQLite
data and undo history. Agent settings and MCP connections persist separately.
Drag **Accounts CRM** to move the Sales group, or click to open it.
To get an editable copy
after an update, run `./adria --init-examples NewExamples` and then
`./adria --workspace NewExamples`. Existing folders are never overwritten.
Click **Accounts CRM**,
**Project planner** or **Sales analytics** to open a full page. Press Escape
to return to the canvas. Zoom in for live previews, or click the zoom percentage and choose **Fit to canvas** for
the overview. **Find app → Gallery** in the showcase opens all 113 components.

Open [Customers](examples/previews/customers.png), add a company and follow
**Revenue report** to see the count change. Switch the reporting period in
[Revenue overview](examples/previews/light-analytics.png), drag tasks in
[Product roadmap](examples/previews/projects.png) or edit [Settings](examples/previews/settings.png).
The canvas and dark pages use Adria Glass on macOS with Metal, Linux and
the web. The same star field continues from the canvas into app pages.
Click the current theme icon in the top bar to choose Dark, Light or Bloody.
Workspace controls stay in the top bar. Apps can define their own navigation
with `ui.sidebar()` or `ui.workspace()`, as in [Settings](examples/settings.js).
Appearance choices last for the current session.
Press **⌘L** (Ctrl+L on Linux) to switch between Light and Dark,
or launch with `./adria --light --accent '#6149bc' --showcase`.

Run `./adria --apps` for the six application examples, `./adria --kit` for
the component kit or `./adria --playground` for the playground. The playground includes Start here, Beta rollout, Studio checklist,
Focus trends, Activity goals and Layout studio. In the showcase, choose
**Find app → Component kit**. Gallery and preview sessions are temporary.

Drag widgets to move them, drag the lower-right corner to resize, and press
⌘G to toggle a 20-point snap grid. Drag empty space or scroll with two fingers to pan.
Use **−** and **+** to zoom, or click the percentage between them for **Fit to canvas** and **Actual size**.
You can also use the wheel, pinch or ⌘-scroll. Hover over an icon to see its action.
Click a widget to work with its controls. **Esc** goes back through linked
pages, then returns to the canvas.

### Application studio

Start a persistent workspace with the [CRM](examples/crm.js),
[project planner](examples/planner.js) and [sales dashboard](examples/insights.js):

```sh
./adria --init-workspace team examples/crm.js examples/planner.js examples/insights.js
./adria --workspace team
```

Run the first command once. The second opens a trusted folder and runs
its pages. For a blank workspace, use `./adria --workspace my-project`
with a new directory name. Press **⌘K** (Ctrl+K on Windows and Linux) to
create an app. Adria validates the first render before saving it.

```text
team/
  workspace.json          Canvas layout and app IDs
  apps/crm/index.js       Editable page source
  apps/crm/migrations/2026_12_27_000001_create_crm.js
  apps/crm/pages/Accounts.js
  apps/crm/pages/Account.js
  apps/crm/pages/Contact.js
  apps/planner/…
  apps/insights/…
  state.sqlite            UI state and app-specific tables
```

The optional `defaults` export in `index.js` initializes UI state such as
filters, routes and unsaved form fields. The CRM stores records in
`app_crm__companies` and `app_crm__contacts`. Inside a page use the local
name, for example `db.table("companies").where("stage", "Active").get()`.
On workspace creation or reopen, Adria runs pending `migrations/*.js` files
in filename order. Insert starter rows in the migration with
`db.table("companies").insert(rows)`. SQLite tracks
completed filenames per app. Keep migration imports and calls out of `index.js`.
Run `npm run studio -- migration team/apps/crm deals` to create a timestamped
file. Add the columns before opening the workspace.
Commit the manifest and app files to share a starting point. Keep
`state.sqlite` and its sidecars private. SQLite data is unencrypted. To back
up live data, close Adria and copy the whole folder.

To migrate a trusted JSON workspace, run `./adria --import-workspace team old.json`
with a **new** directory name. Adria leaves `old.json` untouched. Use
`./adria --compile-workspace team` to inspect the rendered canvas, source
and UI state. It does not export the full contents of application tables.

For a new page, run `npm run studio -- new Contacts.js` followed by
`npm run studio -- dev Contacts.js`. Saving a valid edit reloads the
page from its source and initial state. See [development](docs/development.md)
for shared components and [recipes](docs/recipes.md) for the live examples.

[All six apps](examples/previews/applications.png) · [Editable grid](examples/previews/grid.png) · [OpenCode-generated estimator](examples/previews/estimator.png)

1. In **Sales pipeline**, move Atlas to Won and press **Publish forecast**.
   Both the pipeline and **Revenue lab** should show $11,600. Drag across the
   Trends charts to inspect the same period in both.
2. Explore **Component studio**. Resize the split view, transfer team members,
   choose dates, open a drawer and try inline editing in Records.
3. Edit hours in **Budget sheet** and recalculate. Post a message in **Team
   thread**. Both actions run locally against structured JSON.
4. In **Custom components**, change the vertex count and draw. Try Sketch,
   Workflow and Event log. Drag a different widget onto Custom components
   on the canvas, then evaluate `widget(state.source).state` in Console.

See [custom actions and advanced components](APPLICATIONS.md) for the API,
limits and data integration. `./adria --scripts --catalog` prints a compact
component reference.

### Try the component kit

| Page | Try this |
| --- | --- |
| Orders | Sort by Amount, search for `Ivy`, select a row and open Analytics. |
| Analytics | Drag across bars, compare distributions and adjust the gauge. |
| Project brief | Change plan and seat count. Save the name, enable Ready for review, then inspect the proposal prompt. |
| Planner | Pick a date, enter a title, choose a time and confirm the local preview. |
| Release desk | Expand the file tree, select a diff and inspect the build log. |
| Style library | Compare typography, feedback messages and SF Symbols. |

[Six page previews](examples/previews/pages.png) · [Generated shipping dashboard](examples/previews/shipping.png) · [Capacity planner](examples/previews/capacity.png)

**⌘I** opens the page script with syntax highlighting and line numbers.
Initial, State and Schema show the starting values, live values and type contract.
**Copy** copies the selected section without line numbers or visual wrapping.
Select a file in the inspector to copy or edit only that file. See
[linked page files](docs/recipes.md#linked-page-files) for routing and local imports.
**⌘E** edits the selected file. On the **State** tab, it edits
live values in SQLite. Apply runs the page with the updated values.
In `--page` previews, edits stay in memory. **Remix** prepares a page-specific
request. **⌘K** (Ctrl+K) opens [Genesis](MCP.md#genesis)
in a saved workspace. The agent can inspect code and field values, edit
multiple apps and change the layout. Each edit saves as it succeeds.
Esc stops the run and keeps saved changes. Keep secrets out of forms.
An `ask` button opens a draft
and waits for submission. Example request:

> Update analytics only. Build a shipping dashboard with Overview and Parcels
> tabs. Show a donut and bars on Overview. Start on Parcels with a search field
> and sortable table of four sample parcels.

### Desktop overlay showcase

Run `./run.sh --overlay-showcase` from a source checkout to open a counter,
checklist and simulated mixer in three corners of your desktop. Drag a card
to move it, or drag its bottom-right corner to resize it. Click to expand it across the usable display and temporarily
hide the other cards. Back or Escape restores the previews in their previous
positions and sizes with their updated state. Hover over a preview’s top-right corner
or focus its close button with the keyboard to reveal ×. Click × or press
Escape on a preview to close it. Wayland may restrict moving or resizing.
The command exits when all panels close or expire after five minutes.
Changes stay in memory. No workspace, tray or MCP setup is required.
See [desktop overlays](MCP.md#desktop-overlays) to position your own widgets.

```sh
./run.sh --overlay-showcase --glass
./run.sh --tray counter --glass --page examples/counter.js
```

`--glass` adds a purple-to-mint rim and translucent backing. macOS blurs
the desktop behind it. Other desktops use a tinted background whose
transparency depends on compositor support. The controls stay opaque.

### Tray panel

From a source build, start Adria hidden and open an interactive page over
other windows from the menu bar or system tray:

```sh
./adria --tray counter --page examples/counter.js
```

On macOS and Windows, click the icon to toggle the panel and right-click
for **Quit Adria**. On Linux, choose **Show / hide Adria** or **Quit Adria**
from the icon menu. Linux requires a StatusNotifier tray host and the GTK 3
Ayatana AppIndicator or AppIndicator library. Wayland compositors without
layer-shell control the panel's placement and stacking.

The **×** button or **Escape** at the root hides the page. The process
keeps running and retains the current state until you quit. `--page` keeps
edits in memory. To save edits, use an existing workspace and its app ID,
for example `./adria --tray counter --workspace Team`. The panel loads
the full workspace, including its scheduled jobs and app permissions.
Run only one instance for that workspace to avoid duplicate schedules.

## Integrate a local data source

For a host-managed app, see the [headless Engine API](https://github.com/dbpolito/adria/blob/main/engine/README.md)
and [Kool embedding rehearsal](https://github.com/dbpolito/adria/blob/main/engineering/kool-embedding.md).

```sh
./adria --dump-demo > playground.json
./adria --dump-kit > kit.json
./adria --validate examples/operations.json
./adria --scene examples/operations.json
```

For live updates, start with a full scene:

```sh
cp examples/operations.json live.json
./adria --watch live.json
```

From another terminal in the same directory:

```sh
cp examples/traffic.patch.json live.next
mv live.next live.json
```

Traffic changes from 1,204 to 1,849 req/s and load from 61% to 87%. The
capacity planner keeps its local inputs. A producer can atomically replace
the file with a scene or patch. Adria checks for changed contents about once
a second, pausing during editing, generation, transitions and kit browsing.
Only the latest contents are observed. Use snapshots for rapid feeds. Restore
a full scene before restarting. `--validate` also expects a full scene.
Invalid updates leave the last working view in place. Adria never writes back.

## Native snapshot format

This JSON is the serialized scene used by the host and data producers.
In page source, the SDK converts fluent components to these nodes.

```json
{
  "title": "Capacity",
  "widgets": [{
    "id": "usage", "title": "Storage", "position": [0,-150,0.6],
    "color": "mint", "state": {"used": 64},
    "compact": {"text": "{used}%"},
    "preview": {"column": [{"text":"Storage","size":"title"}, {"progress": "{used}"}]},
    "detail": {"column": [
      {"donut": ["{used}", "{sub:100,used}"]},
      {"text":"{used}% used","size":"display"},
      {"slider": "used", "color": "mint"},
      {"button": "Reset", "confirm": "Reset usage?", "onClick": {"set": "used", "to": 0}}
    ]}
  }]
}
```

`position` is `[centerX, centerY, depth]`, positive right/down, depth 0–1.
Give widgets the same `"group": "Reports"` to move them as a constellation.
Group names are case-sensitive, single-line strings up to 48 UTF-8 bytes.
Use `""` to detach a widget in an update.
Avoid the central hub. Default size is 280×186; `wide:true` gives 346×186.
Keep `compact` to one line (defaults to the title) and `preview` short. Only
`detail` accepts component input. Each node has one component key plus options.

### Component reference

Use `ui.text(value).size("title")` for headings, `"small"` for captions
and `"display"` for large values. Group controls in a `ui.row` or a `ui.card`.
The [component reference](docs/components/index.md) includes common patterns
and the [application guide](APPLICATIONS.md) covers reusable layouts.
For draggable boards, compare `./adria guide ui.kanban` and
`./adria guide ui.sortable`. Planner uses virtual card templates, search,
cross-column moves and draggable headers backed by SQLite.

| Snapshot keys | Payload and behavior |
| --- | --- |
| `column`, `row`, `grid`, `stack`, `scroll` | Nonempty child arrays. Rows and grids wrap at `minWidth` (default 88); stack overlays; scroll creates a 200-point viewport. `gap` 0–40, `columns` 1–6. |
| `card`, `section`, `accordion` | Child arrays with optional `label`. Bind an accordion to a numeric open flag via `bind`. |
| `space`, `divider`, `skeleton` | `true` |
| `text`, `badge`, `status`, `avatar`, `symbol` | Strings. Use text for glyphs, initials for avatar and a Lucide or system icon name for symbol. |
| `code`, `markdown` | Strings. Code is literal. Markdown handles lines beginning with `# `, `## `, `- ` or `> `. |
| `callout` | Text with an optional `label`. Choose `tone`: `info`, `success`, `warning`, `error` or `neutral`. Use `align: "center"` for empty states. |
| `tabs` | Child views with matching `options` strings and numeric `bind`. |
| `list` | String array. Add `bind` for selectable rows or `bind` and `style: "chips"` for compact choices. Read-only styles: `logs`, `bullets`, `numbered`. |
| `button`, `link` | Button label plus `onClick`. Link label plus `bind` pointing to a widget ID. |
| `input` | String state name, optional `label` and `hint`. For search, point the table’s `filter` at this field. |
| `number`, `slider`, `stepper`, `pagination` | Numeric state name, `min`/`max`, optional `step` for slider, stepper and pagination. |
| `checkbox`, `toggle`, `switch`, `rating`, `calendar` | Numeric state name. Flags use 0/1, stars 1–5. Calendar stores day of month for fixed `year` and `month`. |
| `radio`, `select`, `segmented` | Numeric state name and `options` array. Selection indices start at zero. `select` supports search by default and accepts groups such as `[{label:"Layout",options:["Row","Grid"]}]`. Headings and filtering do not change the index. Set `searchable` to `false` to hide search. |
| `datePicker`, `dateTimePicker`, `dateRange`, `monthPicker` | Anchored calendars with string bindings: `YYYY-MM-DD`, local `YYYY-MM-DDTHH:MM`, `YYYY-MM-DD/YYYY-MM-DD` or `YYYY-MM`. |
| `dropdown` | A trigger `label` and an array of buttons for the menu. |
| `buttonGroup` | Connect related `button`, `iconButton` and `dropdown` actions. |
| `table` | Rectangular string rows, header first. Up to 100 records × 8 columns. `filter` names a search string; numeric `sort` and `page` start at 0. `limit` 1–24 with paging. `bind` stores original record number starting at 1. |
| `keyValue`, `feed`, `timeline`, `diff` | Arrays of string pairs. For diff use `+` or `-` in the first column. |
| `chart`, `sparkline`, `bars`, `area`, `histogram`, `heatmap`, `pie`, `donut` | 2–64 unsigned samples or numeric templates. `bind` on bars/histogram stores the selected index. Heatmap uses `columns`. |
| `progress`, `ring`, `gauge`, `rings` | Percentage string like `"{used}"`. For rings supply 1–5 such strings. |
| `canvas`, `line`, `circle` | Canvas children are lines `[x1,y1,x2,y2]` or circles `[cx,cy,radius]` in percentages. Radius ≤50. |

Colors: `ink`, `muted`, `mint`, `lilac`, `amber`, `blue`, `rose`. Basic text
supports `size` (`small`, `body`, `title`, `display`), `align` (`start`,
`center`, `end`) and `weight` (`regular`, `medium`).

Tables automatically align numeric columns to the right and color status
values. To specify formats, supply one per column, for example
`"options":["text","usd","status","text"]`. `usd` formats whole dollar
amounts for display. Keep numeric data unformatted for sorting.

### State and actions

Each widget shares up to 128 named JSON values across its views. Scalar controls
and text bindings accept integers (0–100) or strings (≤1,024 bytes).
Grouped selects support up to 512 choices, with indices from 0 to 511.
Use raw names on controls and `{name}` in display text.
`"show":"flag","equals":1` conditionally displays a node. Integer expressions
include `{sum:a,b}`, `{average:a,b}`, `{mul:a,12}`, `{sub:a,b}`, `{percent:a,b}`
and `{pick:index,First,Second}`. Expressions cannot nest.

Button `onClick` takes one action: `{"set":"name","to":"{draft}"}`,
`{"increment":"used","by":5}`, `{"toggle":"flag"}`, `{"clear":"name"}`,
`{"open":"usage"}`, `{"notify":"Saved {name}"}`, `{"toast":"Done"}` or `{"ask":"Review {name}"}`.
Optional `required:["name","accepted"]` checks nonblank strings and nonzero
numbers. `confirm` asks for confirmation. Scripts are opt-in and run in a
confined interpreter. Native pickers require user input. Apple Maps loads
map data when opened. Sample actions do not modify external systems.

### Updates and bounds

```json
{"update":"usage","state":{"used":80},"preview":{"text":"{used}%","size":"display"}}
```

State merges by name. Each supplied view replaces its entire tree. Omitted
fields survive, including unused state names. `{"add": WIDGET}` and
`{"remove":"usage"}` change membership. Wrap up to 12 operations in
`{"patches":[...]}` for an atomic batch. Full scenes replace the workspace.
Focus follows stable IDs. Scenes have 1–32 widgets, up to 512 nodes per
widget, nesting depth 9 from root depth 0, and a 512 KiB JSON input limit.
Each page can contain up to 128 KiB of UTF-8 source and 128 top-level state fields.

Run `blood test`, `blood check`, `blood lint` and `npm test` for verification.
