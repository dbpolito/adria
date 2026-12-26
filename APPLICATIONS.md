# Building native apps in Adria

Run `./adria --apps` from the trusted Adria checkout after [building both binaries](README.md#run).
This loads [apps.json](examples/apps.json) and enables custom actions. To work
on a copy with automatic saving:

```sh
cp examples/apps.json my-app.json
./adria --scripts --workspace my-app.json
```

`--workspace` atomically replaces the named file with the serialized canvas
after edits. Start with a copy: formatting is discarded. Only the active
workspace is saved. Camera position, dialogs, history and drafts are transient.
Use `--scene FILE` for a read-only source or `--watch FILE` for input from a
producer. Put `--scripts` first to enable scripts with either mode.

## Custom components

PsychoScript runs JavaScript in response to a user action. Return the native
component tree you want Adria to draw. Here's a full scene that updates a
computed metric and the preview together:

```json
{
  "title": "Shipping",
  "widgets": [{
    "id": "parcel",
    "title": "Shipping estimate",
    "position": [0,-150,0.5],
    "state": {"weight":8,"cost":0},
    "data": {"base":5,"perPound":3},
    "preview": {"metric":"${cost}"},
    "detail": {"column":[
      {"text":"Weight: {weight} lb"},
      {"slider":"weight","max":30,"color":"#77d7c4"},
      {"button":"Calculate","onClick":{"script":"return update({state:{cost:Math.min(100,state.weight*data.perPound+data.base)}})"}},
      {"metric":"${cost}"}
    ]}
  }]
}
```

`state` holds native controls. `data` accepts JSON, including arrays, nested
objects, decimals, booleans and null. Use `data` for larger values and records.
Each invocation starts fresh. Only returned changes survive.

For more than one handler, put the JS source in the widget's `program`. Then
`{"script":"publish"}` runs that program with `event === "publish"`. Without a
`program`, the action string itself is the JS source.

| API | Meaning |
| --- | --- |
| `id`, `event`, `state`, `data` | Current widget and action snapshot. |
| `widget(id)` | Read `{id,state,data}` for any widget on this canvas. |
| `update(fields, target=id)` | Merge state, replace data or a complete view, or change title, position, dimensions, wide or color. |
| `replace(key, node, target=id)` | Replace one uniquely keyed node. Include the same `key` in the new node. |
| `batch(...updates)` | Apply 1–12 updates together after validation. |
| `repeat(rows, render)` | Return a native column of rendered rows or an empty state. |
| `literal(value)` | Convert to text, replacing braces with full-width characters to avoid accidental interpolation. |

For example, a widget with `data.items` and a detail node
`{"key":"results","empty":"No matches"}` can replace that node while
updating another widget:

```js
const matches = data.items.filter(x => x.open)
return batch(
  replace("results", {
    key: "results",
    ...repeat(matches, item => ({text: literal(item.name)}))
  }),
  update({state: {total: String(matches.length)}}, "summary")
)
```

The target `summary` must exist. Keep the new tree within the [scene
limits](README.md#updates-and-bounds). A rejected script update keeps the
previous scene. The Blood worker expands keyed replacements to complete
views before Blood validates the updates.

## Page functions

`./adria --showcase` loads [Meridian](scripts/showcase.mjs). Its four pages
are ordinary JavaScript functions evaluated by the Blood interpreter. For a
new widget, set `program` to the following source, initialize `hours` and
`rate` as numeric state and supply a `detail` button with
`"onClick":{"script":"mount"}`. Meridian precomputes its first render with
the same worker so it can open immediately.

```js
export default function Budget({ui,state}) {
  return ui.column([
    ui.row([ui.stepper("hours",{label:"Hours"}),ui.stepper("rate",{label:"Rate"})]),
    ui.metric(state.hours * state.rate,{format:"currency"}),
    ui.button("Reset",{key:"reset",onClick:()=>{ state.hours = 0 }})
  ])
}
```

The worker rebuilds handlers from the current snapshot, runs a selected
callback and renders the resulting detail tree. Keep render functions pure.
Use a unique, stable `key` with each function handler. Named nodes retain
their native identity within the same parent. `ui.node(kind,payload,props)`
constructs an arbitrary native node with declarative actions.

Sliders, steppers, checkboxes, toggles, switches, calendars, ratings, radio
groups, selects, segmented controls, Kanban and reorder controls refresh on
change. Number fields refresh on Return. Set `reactive:false` to defer a
refresh, for example inside a dialog. Use `onSubmit` for text. The SDK
omits unchanged state fields, data and views from the update. A changed view
is still validated as a whole. Use `widget(id)` for a snapshot of another
page and `share(id,{state:{...}})` inside an event handler for an atomic
cross-page update. Shared native bindings update immediately; computed JS
views rerun on their own events.

The SDK includes `ui.dashboard`, `ui.resourceList`, `ui.resourceDetail`,
`ui.settings`, `ui.masterDetail`, `ui.editor` and `ui.workspace`. See
[sdk.js](scripts/sdk.js) for signatures. For plain JSON, 12 component
families [share one registry](primitives.blood) with the OpenCode catalog.
For example `{"text":"Sales","variant":"heading"}` and `{"heading":"Sales"}`
compile to the same renderer. `./adria --scripts --catalog` lists selectors.

### Trust boundary

- Launch from the trusted checkout. `./adria-ps` is the executable Adria
  starts. [The build](scripts/build-worker.py) pins upstream PsychoScript
  and uses its pure Blood core with zero OS capabilities. The interpreter
  receives the snapshot through a JSON binding. No host functions are registered.
- Programs can read **all widget state and data on this canvas**. Do not put
  secrets in the workspace. Sending a request to OpenCode includes the scene,
  user-entered text, approved filenames, programs and data.
- No filesystem, network, shell, imports or OpenCode tools are provided to
  interpreted code. Programs can update existing widgets. They cannot launch
  another script, send a prompt, select a file or remove a widget directly.
  A new button or input action still needs user interaction.
- One persistent worker handles successive events. Each runs in a fresh VM;
  another fresh VM normalizes its output. OpenCode requests release the worker.
  Each VM has a 350 ms timeout, a 32 MiB interpreter heap limit and a
  48,000-byte result limit. The client aborts the worker after three seconds
  per request. These limits do not cap total process memory.
  Use `onSubmit` for expensive work. The UI blocks further edits
  while an action is pending. Input already entered remains if an action fails.
- The `console` evaluates an expression in PsychoScript. Its only output is
  a serialized result in the named text field. It has no system command access.

## Additional component reference

`./adria --scripts --catalog` prints OpenCode's current instructions. See
[gallery.mjs](scripts/gallery.mjs) for authoring examples and run
`npm run examples` to regenerate the studio and calendar scenes from that source.
For a local scheduler with month navigation, day selection and event creation
and removal, run `./adria --scripts --scene examples/schedule.json`.

### Layout, controls and events

| Keys | Usage |
| --- | --- |
| `panel`, `toolbar`, `buttonGroup` | Child arrays. Panels, forms and cards accept `pad` and `radius`. |
| `appShell`, `split`, `sticky` | Two children. Shell uses a narrow leading pane. Split uses `bind` for a draggable percentage (20–80). Sticky keeps a header above a scrolling body. |
| `sidebar`, `verticalTabs` | Child views and matching `options`, `bind` to the selected index. They collapse to a choice grid below `breakpoint`. |
| `dialog`, `drawer`, `menu`, `popover`, `contextMenu` | Child arrays and `label` for the trigger. Menus and popovers use centered modal panels; the drawer opens at the side. Context menus also respond to a click. |
| `hoverCard`, `tooltip` | Children or text, respectively. `label` is the hover target. |
| `iconButton` | SF Symbol plus `onClick`. Buttons accept numeric `disabled` and `loading` bindings. |
| `combo`, `command` | Filter `options` using a string binding. Combo writes the choice to the query. Command sets a separate numeric `bind` index. |
| `multiSelect`, `transfer`, `reorder` | String binding with comma-separated zero-based indices into `options`. |
| `datePicker`, `timePicker` | String binding `YYYY-MM-DD` or `HH:MM`; individual fields have steppers. |
| `colorPicker`, `swatch` | Choose a semantic accent in a string field; show it with `{"swatch":"{tone}"}`. |
| `kpi`, `delta`, `error`, `message`, `spinner` | Text payloads; optional label on the first four. |
| `console`, `jsonViewer` | Console takes a string expression field and separate string output `bind`. JSON viewer takes `"data"` or `"state"`, numeric expansion `bind`, and displays up to 250 lines. |

`dimensions:[width,height]` overrides canvas widget size (180–900 by 100–700).
Use `[]` to restore automatic sizing. `drop` names a string field to receive
the ID of a widget dropped onto this one. The dragged widget returns to its
origin. Colors accept `#RRGGBB`. Containers with `height` accept 48–1,000
points, `breakpoint` 200–1,800, `pad` 0–64 and `radius` 0–60.

`onClick` can be an ordered array of up to 12 actions. All except the last
must be `set`, `toggle`, `clear`, `increment` or `toast`. Earlier changes are
immediately visible to later actions. Use a script `batch` for atomic changes.
`{"toast":"Saved"}` adds a dismissible message to a stack of three.
`input`, `search` and `number` accept a single `onSubmit` (Return) or
`onChange` action. `switch`, `toggle`, `checkbox`, `calendar`, `rating`,
`stepper`, `select`, `radio`, `segmented` and `slider` support
`onChange`; the slider fires it on release.

### Records, planning and charts

- **Table:** `selection` binds comma-separated one-based row IDs. The header
  checkbox selects all matching records. `visible` binds zero-based column
  indices, `widths` binds comma-separated weights (40–300). Drag a header
  divider and release to update its weight. `expanded` supplies one detail
  string per record and needs a selection `bind`. `editable:true` enables
  inline editing of cells containing one string binding, e.g. `"{owner}"`.
- **Sheet:** string binding of pipe-separated cells in row order. `options`
  lists headings; `limit` sets the initial row count. Up to six columns,
  96 displayed cells, 1,024 bytes total. Calculations use explicit actions.
- **Kanban:** `options` are task titles, `hint` is pipe-separated lane names,
  `columns` is 2–6. Bind a string with one comma-separated lane index per task.
  Drag the whole card over a column and release in the highlighted gap.
  Set `bind:"order"` with a separate `order:""` string in state to enable
  ordering within columns. This stores the task indices in display order;
  the main field keeps the original task-to-lane mapping. Without `bind`,
  tasks keep their original order within each lane. Escape or dropping
  outside the board cancels the move. `onChange` runs once on a changed drop.
- **Virtual list:** up to 1,000 strings, `page` names a string offset. The
  wheel moves through a window of `limit` rows. This is a finite local list.
- **Drawing:** bind a string for the sketch coordinates, initially empty.
  Clear with `{"clear":"field"}`. **Workflow** uses x,y percentage pairs in
  a comma-separated string, `options` step labels and numeric `bind` for the
  selected step. Drag to move it. Connections follow the order of the steps.

Matrix charts take rectangular unsigned integer arrays. `multiLine`,
`stackedBars` and `radar` use one row per series. `options` can supply legend
names. The others use one row per mark:

| Chart | Row |
| --- | --- |
| `scatter`, `bubble` | `[x,y]`, `[x,y,size]` |
| `gantt`, `candlestick` | `[start,end]`, `[open,high,low,close]` |
| `waterfall`, `funnel` | `[gain,loss]`, `[amount,0]` |
| `treemap` | `[weight,split]` for a two-part strip |
| `network` | `[x,y,neighborIndex,...]` with zero-based links |

Add numeric `bind` for drag inspection. Line, stacked, waterfall and candle
plots also update on hover. Matrices have at most 64 rows × 64 values.

### Native panels

All take string bindings. `textarea` and `codeEditor` open plain text and
monospaced editors; `richText` handles bold and italic Markdown. `dateRange`
returns `YYYY-MM-DD/YYYY-MM-DD`; `monthPicker` returns `YYYY-MM`.
`map` opens Apple Maps with the supplied `latitude,longitude`; the user can
pan and approve a new center. Opening the map loads tiles from Apple.

`attachment`, `image`, `gallery`, `compare`, `pdf`, `audio` and `video` open
macOS pickers. They preview selected files locally (up to nine images in a
gallery or two side by side). Only approved filenames enter the scene. No
file bytes or paths are uploaded. Media is viewed in panels, outside the
Metal canvas.

### HTTP data producer

Start the `--watch live.json` example in the README. In a second terminal,
point this separate producer at an endpoint you control:

```sh
node scripts/data-feed.mjs "$RECORDS_URL" incidents live.json 30
```

The optional final argument is the polling interval in seconds (minimum 5).
Omit it for one request. The producer performs GET requests without redirects
and expects 1–100 flat JSON objects with up to eight columns. It writes a table
patch via atomic rename. The target needs `query` (string), `sort`, `page` and
`chosen` (numbers). Use a disposable output file: the producer replaces it.
Endpoint selection is outside the generated scene. No API credentials are
provided to the interpreter.
