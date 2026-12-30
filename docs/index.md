# Adria

**[Open the interactive showcase](https://dbpolito.github.io/adria/demo/)** to explore 30 apps in six groups. Open **Gallery** in **Getting started** to try individual components. Changes reset when you reload the demo.

Adria is a native client for building dashboards and small applications on macOS, Linux and Windows (experimental). A scene describes the entire canvas. Each widget has a short preview and a focused page where you can edit values, explore data or run a script.

Drag a task between columns, then open **State** to see what changed. Edit the page in **PsychoScript** and press **Run** to try your changes. **Reset** restores the original example.

<iframe title="Interactive Kanban playground" src="assets/live/preview.html?kanban" loading="lazy" style="display:block;width:100%;height:978px;border:0;border-radius:12px"></iframe>

## Review the components

Try the [application templates](recipes.md) to manage customer accounts,
plan a launch or explore a sales dashboard. The same page files run on desktop.

Explore the [live gallery](gallery.md), browse the [component reference](components/index.md) by family, or search for a component on the local server. Each entry runs the Blood UI component and PsychoScript interpreter in WebAssembly. You can switch appearance, try a narrow layout and download the same source to run in Adria.

| Try | What to look for |
| --- | --- |
| [Kanban](components/kanban.md) | Drag a card into another column, then change its position. |
| [Table](components/table.md) | Sort the revenue column, select records and page through results. |
| [Split](components/split.md) | Drag the divider, then narrow the window. |
| [Workflow](components/workflow.md) | Select a step and reposition it. |
| [Candlestick](components/candlestick.md) | Inspect the values behind a mark. |
| [Dialog](components/dialog.md) | Open the panel, try the action and dismiss it. |

## Run Adria

[Download the v0.1.0 desktop preview](https://github.com/dbpolito/adria/releases/tag/v0.1.0) for Linux x86-64 or macOS 15+ on Apple Silicon. Follow the [installation guide](https://github.com/dbpolito/adria/blob/v0.1.0/INSTALL.md) to verify the checksum and open the showcase. The Mac build is ad hoc signed and not notarized. Gatekeeper may block launch.

To build from source, use Git, Node.js 24.2+ and Blood 0.0.28. See the [platform prerequisites](https://github.com/dbpolito/adria#run). The first build fetches upstream source.

On Windows, run `npm ci`, `npm run build:windows` and `.\adria.exe` in PowerShell. Use Ctrl for ⌘ shortcuts on Windows and Linux.

On macOS and Linux, install the compiler and launch Adria:

```sh
blood toolchain install 0.0.28
./run.sh
```

The `adria` executable includes the PsychoScript worker, MCP server and
offline guide. Run `./run.sh` again to rebuild when inputs change, or
`./run.sh --rebuild` to force a fresh build. To open one page, run
`./run.sh --page examples/projects.js`.

Drag empty space to pan. Use the wheel, pinch or top bar to zoom. Drag a widget to move it or its lower-right corner to resize. ⌘G toggles a 20-point grid. Click the zoom percentage and choose **Fit to canvas** to recenter the view. Click a widget to open it. Escape goes back through linked pages and then to the canvas.

## Connect a browser or desktop

Build with `make web` using the [WebAssembly toolchain](development.md).
Run `./adria web --workspace Team` to open the browser, or
`./adria serve --workspace Team --port 4096` to print a one-time link.
The server holds the workspace, SQLite records, MCP and REST connections,
credentials, Genesis session and background jobs. The public demo stays local
to the browser.

In the connected browser, open **Server** to manage MCP, ask an agent,
pause schedules or pair another client. For a native client, run
`./adria --connect 'PAIRING_URL'` with the full link. Only pair devices
you trust with the entire workspace. Read the
[server guide](https://github.com/dbpolito/adria/blob/main/SERVER.md) for
HTTPS, self-hosting and API instructions.

## Explore the showcase

The desktop showcase starts with a fresh temporary workspace every time.
Open **Genesis** to edit an example, try a new app or undo a turn. Closing
the window discards local edits and data. Agent settings and connections
persist, and actions on external services still take effect.

Run `./adria --showcase` or open the [browser demo](https://dbpolito.github.io/adria/demo/) to explore the same 30 widgets. Try Accounts CRM, Project planner or Microsoft Learn. Press Escape to return to the canvas. Zoom in to see live previews.

Press ⌘P or Ctrl+P to open **Find app** from the canvas or an app. Type a title, app ID or group, use ↑ and ↓ to select a match, then press Enter. On the showcase canvas you can also search for Component kit or Gallery. The desktop showcase has a **Gallery** tile in **Getting started**.

Add a company in Customers. Open Revenue report and check that the company count increased. Change the reporting period. In Product roadmap, move a task into Completed and watch the total. In Settings, edit the workspace preferences. These examples use local data.

Press ⌘L to switch appearance. To set the accent at launch:

```sh
./adria --light --accent '#6149bc' --showcase
```

| Launch mode | What to review |
| --- | --- |
| `./adria --playground` | Canvas, semantic zoom, metrics and shared controls |
| `./adria --kit` | Six pages including Orders, Planner and Style library |
| `./adria --apps` | Scripted examples including sales forecasts, drawing and spreadsheet calculations |
| `./adria --gallery` | Choose an example in the grouped menu or use the arrows. Compare its Initial and live State tabs. |
| `./adria --scripts --scene examples/schedule.json` | Month navigation and local event creation |

## Group widgets on the canvas

Choose **⋯ → Group apps** in the top bar, click two or more widgets, then
choose **Group (2)** or the count shown. Give the constellation a name or
leave it blank for an automatic name. Drag the constellation title
to move the whole group. Drag a widget to move it independently,
click it to open it or drag its lower-right corner to resize it.

To edit a group, choose **⋯ → Group apps** and click one of its members first.
Click widgets to add or remove them, rename the group, or choose **Ungroup**.
Escape cancels the selection. Saved workspaces remember the groups.

## Build a page

Start with a [PsychoScript function](scripting.md). Run `./adria --page examples/counter.js` to try one. Add [state and actions](actions.md) or connect a [data source](data.md). The [snapshot schema](schema.md) describes how Blood stores the rendered result.

All 113 components use fluent builders. Pass a value or binding to the constructor and chain modifiers such as `.options(["Day", "Week"])` or `.onClick(reset)`. Containers take individual children or one array. Save the page and run `./adria --page capacity.js`.

`capacity.js`

```js
export default function Capacity({ ui, state, initialState, notify }) {
  return ui.page().title("Capacity").color("mint").wide(true)
    .preview(ui.progress("{used}"))
    .compact(ui.text("{used}%"))
    .detail(ui.column(
      ui.kpi(100 - state.used + "%").label("Remaining"),
      ui.slider("used"),
      ui.button("Reset").onClick(() => {
        state.used = initialState.used
        notify("Capacity reset")
      })
    ).gap(12))
}

export const defaults = {"used": 64}
```

Reset shows an [in-app notification](scripting.md#psychoscript-custom-components-notifications). On desktop,
open **⋯ → MCP servers** to enable OS alerts or pause [background reads](scripting.md#psychoscript-custom-components-connected-pages-desktop).
Use `./adria guide notifications` for examples offline.

## Genesis

Genesis lets you build and edit apps with an AI agent. Install and sign in to an ACP agent. Press ⌘K or Ctrl+K, select the agent beside **Genesis** and try:

> Build a capacity planner with a usage slider, a remaining-capacity metric, and a Reset button. Show usage in the canvas preview.

Use ⌘I to read the full page script with syntax highlighting and line numbers. State shows live controls and records. Schema shows their declared types. **Copy** copies the selected section without line numbers or visual wrapping. See [separate page inputs](scripting.md) for the file layout.

⌘E opens the page source for local editing. Apply runs the new function with the current state. Remix prepares a request about that widget. Your agent can read field values and edit the whole workspace. Each successful edit saves immediately. Esc stops further work. Keep credentials and private records out of examples.

Choose **Read only** to explore without allowing MCP edits. Before a writable
turn, Adria saves a checkpoint. **Undo turn** restores source, layout and
bindings when no other writer intervened. Applied migrations and database
records stay in place.

## Workspaces and backups

The desktop app creates `Adria.workspace/` with the examples on first launch.
Use `--showcase` for a temporary demo or `--workspace DIR` for a trusted
project directory. A new directory starts empty. To start with selected apps:

```sh
./adria --init-workspace team examples/counter.js examples/projects.js examples/settings.js
./adria --workspace team
```

Each app has an `apps/<id>/index.js` with an optional `defaults` export.
Adria stores the layout in `workspace.json` and live values in `state.sqlite`.
The database is unencrypted. Use a new destination for each copy:

```sh
./adria --backup-workspace team team-backup
./adria --restore-workspace team-backup team-restored
./adria --export-bundle team team-bundle
```

Keep backups private: they include live records. Bundles start from app
defaults and migrations and include all files in `assets/`. Review the
source, seed data and attachments before sharing.

To migrate a trusted older workspace, run `./adria --import-workspace new-folder old.json`.
The original file stays intact.
