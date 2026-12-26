# Adria · Native generative dashboards

Adria renders a spatial workspace in Blood UI and Metal on macOS. Each glass
widget opens into a scrollable page. OpenCode can compose the same nested JSON
that powers the galleries and the Meridian showcase.

![Meridian customers](examples/previews/customers.png)

## Run

Use Apple Silicon, macOS 15+, Xcode Command Line Tools 16.3+ and Blood 0.0.23.
OpenCode v2 on `PATH` is needed only for generation. The native worker uses
[PsychoScript's Blood VM](https://github.com/anomalyco/psychoscript/tree/dev/blood)
with Blood 0.0.19, installed alongside 0.0.23. From a trusted checkout:

```sh
blood toolchain install 0.0.19
make
./adria --showcase
```

`make` uses Python 3 and Git to fetch the pinned upstream sources and build
`adria-ps` alongside `adria`. All gallery modes run without Node. Node 24.2+
is used for development tools (`npm run examples`, `npm test`) and the optional
HTTP publisher. `make test` checks both binaries. `make frames` uses ffmpeg
to export Metal captures under `examples/frames/` for visual review.

### Meridian

Open [Customers](examples/previews/customers.png), add a company and follow
**Revenue report** to see the count change. Switch the reporting period in
[Revenue overview](examples/previews/light-analytics.png), drag tasks in
[Product roadmap](examples/previews/projects.png) or edit [Settings](examples/previews/settings.png).
[The canvas](examples/previews/canvas.png) keeps its glass treatment.
Focused pages use a neutral palette. Press **⌘L** to change appearance,
or launch with `./adria --light --accent '#6149bc' --showcase`.

Run `./adria --apps` for the six application examples, `./adria --kit` for
the component kit or `./adria` for the playground. The playground includes Start here, Beta rollout, Studio checklist,
Focus trends, Activity goals and Layout studio. The top bar switches between
the current canvas and the component kit. Changes survive gallery switches in
memory and disappear on quit unless you start with `--workspace FILE`.

Drag widgets to move them, drag the lower-right corner to resize, and press
⌘G to toggle a 20-point snap grid. Drag empty space or scroll with two fingers to pan.
Zoom with the dock, wheel, pinch or ⌘-scroll. **Fit** recenters the canvas.
Click a widget to work with its controls. **Esc** goes back through linked
pages, then returns to the canvas.

### Application studio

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
   on the canvas, then evaluate `widget(state.source).data` in Console.

See [custom actions and advanced components](APPLICATIONS.md) for the API,
limits and data integration. `./adria --scripts --catalog` prints the same
component instructions sent to OpenCode.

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

**⌘I** shows the current widget. **⌘E** preloads a small local JSON patch;
replace it or press Return to apply. **Remix** prepares a widget-specific
request. **⌘K** opens the general prompt. Generation sends your request and
the active canvas, including field values, to the OpenCode session in the
current directory. Keep secrets out of forms. An `ask` button opens a draft
and waits for submission. Example request:

> Update analytics only. Build a shipping dashboard with Overview and Parcels
> tabs. Show a donut and bars on Overview. Start on Parcels with a search field
> and sortable table of four sample parcels.

## Integrate a local data source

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

## Scene format

```json
{
  "title": "Capacity",
  "widgets": [{
    "id": "usage", "title": "Storage", "position": [0,-150,0.6],
    "color": "mint", "state": {"used": 64},
    "compact": {"text": "{used}%"},
    "preview": {"column": [{"heading": "Storage"}, {"progress": "{used}"}]},
    "detail": {"column": [
      {"donut": ["{used}", "{sub:100,used}"]},
      {"metric": "{used}% used"},
      {"slider": "used", "color": "mint"},
      {"button": "Reset", "confirm": "Reset usage?", "onClick": {"set": "used", "to": 0}}
    ]}
  }]
}
```

`position` is `[centerX, centerY, depth]`, positive right/down, depth 0–1.
Avoid the central hub. Default size is 280×186; `wide:true` gives 346×186.
Keep `compact` to one line (defaults to the title) and `preview` short. Only
`detail` accepts component input. Each node has one component key plus options.

### Component reference

The three galleries exercise 138 keys, including layout and drawing
primitives. The first two cover the 77 below. The application studio
demonstrates the [additional keys](APPLICATIONS.md).

| Keys | Payload and behavior |
| --- | --- |
| `column`, `row`, `grid`, `wrap`, `stack`, `scroll` | Nonempty child arrays. Rows and grids reflow; stack overlays; scroll creates a 200-point viewport. `gap` 0–40, `columns` 1–6. |
| `card`, `form`, `section`, `accordion`, `tree` | Child arrays with optional `label`. Bind accordion/tree to a numeric open flag via `bind`. |
| `space`, `divider`, `skeleton` | `true` |
| `heading`, `text`, `metric`, `badge`, `caption`, `hero`, `price`, `status`, `icon`, `avatar`, `symbol` | Strings. Use a glyph for icon, initials for avatar and an SF Symbol name for symbol. |
| `code`, `markdown`, `quote`, `kbd`, `banner`, `alert`, `callout`, `empty` | Strings. Code is literal. Markdown handles lines beginning with `# `, `## `, `- ` or `> `. |
| `tabs` | Child views with matching `options` strings and numeric `bind`. |
| `list`, `steps`, `breadcrumbs`, `tags`, `logs`, `bullets`, `numbered` | String arrays. Add `bind` for selectable items. |
| `button`, `link` | Button label plus `onClick`. Link label plus `bind` pointing to a widget ID. |
| `input`, `search` | String state name, optional `label` and `hint`. Single-line. |
| `number`, `slider`, `stepper`, `pagination` | Numeric state name, `min`/`max`, optional `step` for slider, stepper and pagination. |
| `checkbox`, `toggle`, `switch`, `rating`, `calendar` | Numeric state name. Flags use 0/1, stars 1–5. Calendar stores day of month for fixed `year` and `month`. |
| `radio`, `select`, `segmented` | Numeric state name and `options` array. Selection indices start at zero. |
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

Each widget shares up to 32 named integers (0–100) or strings (≤1,024 bytes)
across its views. Use raw names on controls and `{name}` in display text.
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
{"update":"usage","state":{"used":80},"preview":{"metric":"{used}%"}}
```

State merges by name. Each supplied view replaces its entire tree. Omitted
fields survive, including unused state names. `{"add": WIDGET}` and
`{"remove":"usage"}` change membership. Wrap up to 12 operations in
`{"patches":[...]}` for an atomic batch. Full scenes replace the workspace.
Focus follows stable IDs. Scenes have 1–12 widgets, up to 128 nodes per
widget, nesting depth 9 from root depth 0, and a 48,000-byte JSON input limit.

Run `blood test`, `blood check`, `blood lint` and `npm test` for verification.
