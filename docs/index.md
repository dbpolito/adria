# Adria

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

Use Git, Node.js 24.2+ and Blood 0.0.25. See the [platform prerequisites](https://github.com/dbpolito/adria#run). The first build fetches upstream source.

On Windows, run `npm ci`, `npm run build:windows` and `.\adria.exe` in PowerShell. Use Ctrl for ⌘ shortcuts on Windows and Linux.

On macOS and Linux, install the shared compiler for Adria and its PsychoScript worker:

```sh
blood toolchain install 0.0.25
./run.sh
```

Use `./run.sh` for subsequent launches. It compares the contents of both
binaries and their source files with the last successful build and rebuilds
only what changed. `./run.sh --rebuild` forces both to rebuild. To open
one page, run `./run.sh --page examples/projects.js`.

Drag empty space to pan. Use the wheel, pinch or dock to zoom. Drag a widget to move it or its lower-right corner to resize. ⌘G toggles a 20-point grid. Fit recenters the view. Click a widget to open it. Escape goes back through linked pages and then to the canvas.

## Explore the showcase

Desktop and browser open the same 30 widgets. Try Accounts CRM, Project planner or Microsoft Learn. Press Escape to return to the canvas. Zoom in to see live previews, or open Gallery for the 113 individual components.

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

## Build a page

Start with a [PsychoScript function](scripting.md). Run `./adria --page examples/counter.js` to try one. Add [state and actions](actions.md) or connect a [data source](data.md). The [snapshot schema](schema.md) describes how Blood stores the rendered result.

All 113 components use fluent builders. Pass a value or binding to the constructor and chain modifiers such as `.options(["Day", "Week"])` or `.onClick(reset)`. Containers take individual children or one array. Save the page and run `./adria --page capacity.js`.

`capacity.js`

```js
export default function Capacity({ ui, state, initialState }) {
  return ui.page().title("Capacity").color("mint").wide(true)
    .preview(ui.progress("{used}"))
    .compact(ui.text("{used}%"))
    .detail(ui.column(
      ui.kpi(100 - state.used + "%").label("Remaining"),
      ui.slider("used"),
      ui.button("Reset").onClick(() => state.used = initialState.used)
    ).gap(12))
}

export const defaults = {"used": 64}
```

Install and sign in to an ACP agent. Press ⌘K or Ctrl+K, select the agent beside **Ask AI** and try:

> Build a capacity planner with a usage slider, a remaining-capacity metric, and a Reset button. Show usage in the canvas preview.

Use ⌘I to read the full page script with syntax highlighting and line numbers. State shows live controls and records. Schema shows their declared types. **Copy** copies the selected section without line numbers or visual wrapping. See [separate page inputs](scripting.md) for the file layout.

⌘E opens the page source for local editing. Apply runs the new function with the current state. Remix prepares a request about that widget. Your agent can read field values and edit the whole workspace. Each successful edit saves immediately. Esc stops further work. Keep credentials and private records out of examples.

The desktop app creates `Adria.workspace/` with the examples on first launch.
Use `--showcase` for a temporary demo or `--workspace DIR` for a trusted
project directory. A new directory starts empty. To start with selected apps:

```sh
./adria --init-workspace team examples/counter.js examples/projects.js examples/settings.js
./adria --workspace team
```

Each app has an `apps/<id>/index.js` with an optional `defaults` export.
Adria stores the layout in `workspace.json` and live values in `state.sqlite`.
The database is unencrypted. Close Adria before copying the whole folder for backup.
To migrate a trusted older workspace, run `./adria --import-workspace new-folder old.json`.
The original file stays intact.
