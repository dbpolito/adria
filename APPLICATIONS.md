# Building native apps in Adria

Run `./adria --apps` from the trusted Adria checkout after [building Adria](README.md#run).
This loads [apps.json](examples/apps.json) and enables custom actions. To work
on a copy with automatic saving:

```sh
./adria --import-workspace my-app examples/apps.json
./adria --workspace my-app
```

`--workspace` opens a trusted directory and runs its scripts. The import
leaves the original snapshot untouched. Camera position, dialogs, history and drafts are transient.
Use `--scene FILE` for a read-only source or `--watch FILE` for input from a
producer. Put `--scripts` first to enable scripts with either mode.

## Custom components

### Start with a page

Run `./adria --page examples/counter.js` or supply several `.js` files to open
a canvas. Each file starts with one named `export default function`. The
lowercase name becomes its unique ID. The native worker mounts pages in
argument order. On first render a page can read pages already mounted.

### Fluent syntax

Try `./adria --page examples/fluent.js`. Type a name and press Return or
click **Greet**. All 113 components use fluent builders. Pass the value,
field name or data to the constructor and chain modifiers for configuration
and callbacks. A second properties object is invalid. Return the last call
in the chain; no finalizer is needed.

Containers skip `null` and `false` children, including in child arrays.
For example, `ui.column(result && toolbar, body)` omits the toolbar when
`result` is null. Return `null` explicitly from conditional renderers:
`undefined` is an error. Child counts, option counts and indices apply
after filtering. Data arrays such as table rows are unchanged.

Put starting values in the optional `defaults` export. Adria supplies them as
`initialState` and gives the page a separate live `state`. Callbacks update
`state`. End the file with `export const defaults = ` followed by a static
JSON object. Use double quotes for keys and strings.

`counter.js`

```js
export default function Counter({ ui, state, initialState }) {
  return ui.column(
    ui.text(state.count).size("display"),
    ui.button("Increment")
      .variant("primary")
      .onClick(() => state.count = (state.count + 1) % 101),
    ui.button("Reset").variant("subtle").onClick(() => state.count = initialState.count)
  ).gap(12)
}

export const defaults = {"count": 0}
```

Containers take children as separate arguments or a single array, so
`ui.card(first, second)` and `ui.card([first, second])` are equivalent.
Keep data arrays together: `ui.chart([4, 8, 6])` takes one series and
`ui.select("team").options(["Design", "Research"])` binds a choice index.
Pass handlers directly to modifiers such as `.onClick(save)` and
`.onSubmit(search)`. A modifier can also take a component, as in
`ui.dialog(form).label("Edit").primary(ui.button("Save").onClick(save))`.

The same page runs in Adria and in the docs playground. Type a dot after
`ui.button("Save")` in the playground to see available modifiers.

Each modifier updates the
same builder, so create a fresh one for each variation. Avoid spreading the
builder or reading its properties as a plain object. Set `.key("save")`
before or after `.onClick(save)`; both register the same handler.
Keys accept opaque IDs including spaces, punctuation and Unicode. Use nonblank
strings of up to 512 UTF-8 bytes without ASCII control characters. Keep them
unique among siblings and across handlers of the same kind. Kit preserves
the original key. Callback names use `encodeURIComponent` on the key to keep
index separators unambiguous. Copy the rendered script for simulation.

### Notifications

Use `notify(message)` or `notify(title, body)` inside an action. Entry
pages, linked routes and `ui.component` builders receive `notify` alongside
`ui`. Plain PsychoScript actions can call it directly.

```js
export default function Tasks({ui, state, notify}) {
  return ui.button("Complete").onClick(() => {
    state.done = true
    notify("Tasks", "Marked complete")
  })
}
export const defaults = {"done":false}
```

Messages are single-line strings up to 180 characters including `: ` between
title and body. Adria shows the last message when the action succeeds.
The workspace bell keeps the latest 50 messages and toasts for this
session. Opening the panel leaves unread messages unchanged. Use **Mark read**,
**Mark unread** or **Mark all read**. History and read status stay local
to the window and disappear when it closes or reloads.

Rendering a page cannot trigger a notification. Browser previews show
in-app messages only. The desktop adds the app ID and can send the text
to the operating system when **MCP → Desktop alerts** is on. Avoid sensitive
details: messages can appear on the lock screen.

A connected query loader can call `notify` after reading data. This sends
an explicit message on each successful load that calls it, including the
first. To alert only on changes, use the `notify:true` query option instead.

```js
const inbox = query("inbox", async () => {
  const data = await tools.mail.summary()
  if (data.urgent > 0) notify("Inbox", data.urgent + " urgent messages")
  return data
}, {background:true, every:300})
```

### Application tables

Save these two files, then run `./adria --init-workspace Team notes.js`
and `./adria --workspace Team`.

`notes/migrations/2026_12_27_000001_create_notes.js`

```js
export default function CreateNotes({ schema, db }) {
  schema.create("notes", table => {
    table.id()
    table.string("body")
    table.integer("priority").default(0)
  })
  db.table("notes").insert([{ body: "Check the launch plan", priority: 1 }])
}
```

`notes.js`

```js
export default function Notes({ ui, db, literal }) {
  const notes = db.table("notes")
  return ui.column(
    ui.button("Add note").onClick(() => notes.insert({ body: "New note" })),
    ...notes.orderBy("priority", "desc").limit(10).get().map(note =>
      ui.button(literal(note.body)).key("note-" + note.id)
        .onClick(() => notes.where("id", note.id).update({ priority: note.priority + 1 }))
    )
  )
}
```

The native host creates `app_notes__notes` in `Team/state.sqlite`.
Another application can declare its own `notes`. Use lowercase names with
single underscores. Each table requires an `id`: use `table.id()` for an
automatic integer or `table.string("id")` for an explicit string.
Columns support `.default(value)`, `.unique()` and `.references("table")`.
Create the parent first. For integer keys use
`table.foreignId("company_id").references("companies")`.

In the workspace, put new files in `Team/apps/notes/migrations/` alongside
`index.js`. Adria scans that folder on creation and reopen, before rendering
the page. It runs pending `.js` files in filename order. Prefix each name with
`YYYY_MM_DD_HHMMSS_` so dependencies come first. A migration can call
`db.table(name).insert(row)` or insert up to 100 rows at once with an array.
Later migrations can add rows to existing tables. Standalone pages can use
a sibling `migrations/` folder or group files under the page stem as above.

Run `npm run studio -- migration Team/apps/notes tags` to generate a
timestamped `create_tags.js` migration with an integer ID. Add the other
columns before reopening the workspace.

`adria_migration_runs` records each completed filename per app in SQLite.
If a migration or initial render fails, the pending batch rolls back.
Keep applied filenames stable. Editing a completed file does not rerun it.
Add another file for a new table. Changing or dropping columns is not
supported yet.

This example needs no `state` parameter or `defaults` export. Use them
when the interface needs defaults for a route, filter or unsaved draft.

Queries support equality filters with `.where(field, value)`, substring
matching with `.search(["body"], text)`, one sort key, `.offset(n)` and
`.limit(1..100)`. Finish with `.get()`, `.find(id)`, `.count()` or
`.sum("priority")`. Outside migrations, writes belong in event handlers. Updates and deletes
require a filter, e.g. `notes.where("id", id).delete()`.

Repeated `.find(id)` calls on a small private table can share one lookup
per render. Writes invalidate it. For larger collections, fetch a bounded
page with `.get()` and index the rows by ID before rendering. Each script
exchange allows at most 32 database requests, including migration work.
On native pages with migrations, `Date.now()` and `new Date()` use one
timestamp throughout each database exchange. A callback can use an ISO
timestamp in an insert even when Adria replays it to resolve later reads.

Pass a query directly to `ui.resourceTable` with a `page` binding for SQL
paging. Sorting and searching use stored values. For bulk selection use
an array. `table.bind()` exposes a small ordered table to controls such as
Kanban that mutate `state.tasks` directly. These lists are kept in memory
and written back to their own tables. Keep table names distinct from UI state keys.

To let another workspace app read a table, call `table.shareWith("report")`
inside its `schema.create` callback. In the Report app, look up an order's
company with `db.related("crm","companies").find(order.company_id)`.
This reads the whole shared row. Only grant access to intended app IDs.
The owner keeps write access. Related queries support filters and aggregates;
they do not add a SQLite foreign key across apps. Create and migrate the
owner first. Give the reader a fallback for missing records.

`--page` and standalone browser demos run SQLite in memory. Workspaces use
`state.sqlite`. `--showcase` creates a fresh temporary workspace for Genesis
and removes it on close.
Open the inspector with **⌘I** (**Ctrl+I** on Linux and Windows) and choose
**Database** to browse the current application's tables. Select a table to
see its columns and records. The viewer is read-only. **State** shows UI
values and explicitly bound collections.

### Connected pages (desktop)

For read results use `ui.queryView(result, render, empty)`. Pass `null` if
the grant is missing. The helper shows a skeleton before the first result,
keeps cached data visible during refresh, and shows errors with a Retry
button calling `result.refresh()`. It treats null data and empty arrays as
empty. Supply custom empty text or a component. For example:

```js
const result = tools?.support?.list
  ? query("tickets", async () => (await tools.support.list({})).tickets)
  : null
return ui.queryView(result, tickets => ui.column(tickets.map(t =>
  ui.text(literal(t.subject)))), "No tickets")
```

#### Manage MCP servers

Open **⋯ → MCP servers** in the canvas toolbar. Choose **Add server**, give it a name
such as `linear`, and enter a Streamable HTTP URL or a local stdio command.
Use a JSON array for commands with spaces in an argument. Local commands run
as your user, without a shell. Only add servers you trust.

1. Choose **Manage → Connect** to check the connection and list tools.
2. If prompted, choose **Sign in** and finish authorization in your browser.
   Adria uses OAuth discovery, PKCE and a loopback callback. It tries dynamic
   client registration unless you supplied a public client ID. For a fixed
   callback, set `"oauth": {"client_id":"…","callback_port":19876}` in the
   server entry and register `http://127.0.0.1:19876/callback`. Servers with
   custom headers or `"oauth":false` skip browser sign-in.
3. New servers default to **All apps**, including future apps in this workspace.
   To restrict a server, choose **Selected apps**, check the apps you trust and
   **Save selection**. An empty selection blocks every app. You can set this
   before connecting. Existing custom grants stay in place.
   After discovery, only tools marked read-only default to **Read** for automatic
   queries. Other tools default to **Write** and require a confirmed action.
   Use **Customize per app** to override a tool or turn it **Off**. Permissions
   follow the app ID across source edits.
4. **Disable** suspends access without losing grants. **Sign out** deletes
   the local session. **Remove** also deletes the server and its grants.

Server settings are stored by workspace path under `~/.adria/mcp/`. The
showcase has a separate profile. With `--tools FILE`, the manager edits that
file directly. Keep passwords and tokens out of URLs and commands.
OAuth sessions refresh automatically and live in `~/.adria/auth.sqlite`,
outside the workspace and its backups. This database is **unencrypted**.
Keep it private. Sign-out does not revoke access at the provider.

Set `ADRIA_CREDENTIAL_STORE=system` before launching Adria to use macOS
Keychain, Windows Credential Manager or Linux Secret Service (libsecret
and an unlocked keyring). The system store is opt-in. Sign out before
switching stores and sign in again afterwards. Existing credentials stay
in their original store until removed. If the selected store is unavailable
or rejects the session size, Adria reports an error without falling back
to another store.

#### Examples and configuration

Run `./run.sh --showcase` and open **Microsoft Learn** for a working example.
Search or select a suggested topic to send a query to the
[free Microsoft Learn MCP server](https://learn.microsoft.com/en-us/training/support/mcp).
No credentials are required. The built-in grant in [tools/learn.json](tools/learn.json)
allows only `microsoft_docs_search` for this page. Use **Article URL** to copy
a result's address. Browser previews use
three local samples. The unmodified Learn example also gets live search in
the default desktop workspace and when opened directly. Keep `examples/`
beside the executable so Adria can verify the page and its linked source.
An existing MCP profile or explicit `--tools` file takes precedence. For
edited copies, grant the search tool in **MCP** or run
`./adria --tools tools/learn.json --workspace Adria.workspace`.

The desktop executable includes the MCP client and OAuth flow.
Try the public GitHub example:

```sh
./adria --tools examples/connected/tools.json --page examples/connected/issues.js
```

Add `--tools /path/to/tools.json` before `--workspace` to enable connections
for a workspace. Only use a trusted configuration and trusted page code:
local MCP commands run as you, and grants apply by app ID, including after
source edits. Keep the file outside untrusted workspaces. A page can read
other widgets' state and send data to authorized tools. No OpenCode session,
model, or shared OAuth credentials are involved. Adria runs
without Node, Go or `node_modules`. Local MCP servers may have their own
runtime requirements. Browser previews have no connections.

```json
{
  "mcp": {
    "servers": {
      "inventory": {
        "type": "local",
        "command": ["inventory-server"],
        "environment": {"TOKEN": "{env:INVENTORY_TOKEN}"}
      },
      "support": {
        "type": "remote",
        "url": "https://support.example.org/mcp",
        "headers": {"Authorization": "Bearer {env:SUPPORT_TOKEN}"}
      }
    }
  },
  "apps": {
    "orders": {"read": ["inventory.list"], "write": ["support.open_ticket"]}
  }
}
```

Local servers use stdio with the configuration directory as their working
directory. Remote servers use Streamable HTTP. For JSON APIs, configure
`api.<server>.<name>` as in the example. GET sends query parameters; other
methods require a write grant and send a JSON body. Use HTTPS or loopback HTTP.
Only grant `read` for operations safe to repeat. Adria checks arguments against
input schemas. MCP results prefer `structuredContent`, then JSON or plain text.

In authoring MCP, test the example below with synthetic data:
`fixtures: {tools:["inventory.list","support.open_ticket"],queries:{orders:{data:[]}}}`.
Use this on `validate_app`, `render_app`, `simulate_action`, `inspect_layout`
or `screenshot_app`. Match the loader's return value, here the extracted
array. Also try populated data, `{error:"Offline"}` and an omitted query key
for loading. Fixtures skip loaders, block tool calls and never persist.

```js
export default function Orders({ui, query, tools}) {
  if (!query || !tools?.inventory?.list || !tools?.support?.open_ticket) {
    return ui.callout("Connect inventory and support in the desktop MCP panel.")
  }
  const orders = query("orders", async () => {
    const result = await tools.inventory.list({})
    return result.orders
  })
  return ui.column(
    ui.button("Refresh").onClick(() => orders.refresh()),
    ui.resourceTable(orders, [ui.tableColumn("number")]),
    ui.button("Request review").confirm("Create a support ticket?").onClick(async () => {
      await tools.support.open_ticket({subject: "Review orders"})
      orders.refresh()
    })
  )
}
```

Pass `search` into a page and call `search("list")` or
`search({namespace: "inventory"})` for granted paths and schemas. The Tools
inspector and `./adria --catalog /path/to/tools.json` show the catalog.
Use bracket notation for names with hyphens. Compose independent calls with
`await Promise.all([...])`. A query exposes `data`, `loading`, `error` and
`refresh()`. Include filters in its key. For automatic reads while a page
is open, use `query("orders", () => tools.inventory.list(), {every:60})`.
The interval is in seconds (10–86400). Add `background:true` to keep
reading when you switch to a different app or return to the canvas:

```js
const orders = query("orders", () => tools.inventory.list(),
  {every:60, background:true, notify:true})
const report = query("report", () => tools.inventory.summary(),
  {cron:"0 9 * * 1-5", notify:true})
```

Cron uses five UTC fields: minute, hour, day of month, month and day of
week. The report above loads once to populate the cache, then at 09:00 UTC
on weekdays. Cron defaults to background execution; set `background:false`
to restrict it to the selected page. Choose either `every` or `cron`.
After a delay, one refresh covers missed runs. Schedules run only while
the workspace is open. They use the app's granted reads. A background
render cannot commit binding edits, database changes or remote writes.
The next foreground render uses the refreshed cache.

`notify:true` shows a toast when a successful scheduled result differs
from the previous successful load. Initial loads are silent. **MCP servers**
has **Pause background** and **Desktop alerts** controls for this session.
Desktop alerts default to off. Automatic change notices use the app ID and
a generic message. Explicit `notify()` calls supply their own text. Desktop
alerts are limited to one every ten seconds across the workspace. OS settings may silence
alerts. Unbundled macOS builds request Dock attention instead.
Refresh waits while editing or another action is running. Results and errors are cached in
memory per app and source until refresh, eviction or worker restart. Keep
SQLite operations outside loaders. Desktop opens with a deferred render;
`--compile-page` and `--compile-workspace` wait for the initial queries.
When a conditional query disappears on a foreground render, the page is
replaced or `refresh()` supersedes a read, the host cancels outstanding
loader HTTP requests and skips abandoned queued reads. Local MCP commands
already running may still finish. Late replies are discarded. Cancellation
does not undo work already performed by a remote service. HTTP 429
pauses requests to that configured URL in the same worker thread for the
numeric Retry-After interval (1–86400 seconds, default 60 for other values).
Refresh after the cooldown or wait for the next scheduled read. Writes
are never automatically retried. Use independent queries for partial results.

#### Keeping successful reads across restarts

Set `cacheFor` to a whole number of seconds from 1 to 86400. Adria checks
expiry on mount. Use `every` or `cron` for periodic refresh. `cacheFor:0`
(the default) uses the original in-memory behavior without time expiry.

```js
const orders = query("orders:"+state.region,
  () => tools.inventory.list({region:state.region}),
  {every:60, cacheFor:900})
return ui.queryView(orders, rows =>
  ui.resourceTable(rows,[ui.tableColumn("name")]))
```

Include all filters, cursors and account choices in the key. During a
refresh, the last successful value remains available. `receivedAt` is its
Unix timestamp in seconds. On a network failure, HTTP 429 or 5xx within
the lifetime, `stale` is true and `error` explains the failure. `ui.queryView`
shows a warning, Retry and the previous data. Authentication failures
discard the cached result. Never use stale data as authorization to write.

The workspace owner must also start Adria with `ADRIA_QUERY_CACHE=1`
to persist eligible results. This applies to saved workspaces using REST
or remote MCP. Apps with local command grants stay memory-only. A different
workspace, app, source, query key, configuration or credential selects a
different cache entry. OAuth token rotation can cause a miss.

Successful results are stored **unencrypted** in `~/.adria/query-cache.sqlite`
on the host. Use only for data you may retain locally. Up to 128 results
of at most 256 KiB each are kept. Expired entries are ignored and pruned
on subsequent writes. Stop Adria before deleting this file to clear all
saved query results. Disabling the environment setting stops disk access
without deleting existing entries. Offline MCP fixtures bypass this cache.

Writes require a confirmed click, submit or card/list move. Confirmation authorizes the
handler, which may call several granted tools. SQLite replay reuses tool
results for that interaction. A remote write cannot roll back if a later
render fails or the connection drops; check the remote service before retrying.
Each evaluation allows 24 tool calls, with a 256 KiB limit per tool result.

### Separate page inputs

Run `./adria --page examples/projects.js`. The project board uses these files:

| File | Purpose |
| --- | --- |
| `projects.js` | Page, initial controls and drafts |
| `projects/migrations/2026_12_27_000001_create_projects.js` | Column and task tables with starter rows |

For a state-only board, `ui.kanban("tasks").bind("columns")` can use this minimal state:

```json
{
  "columns": [{"id":"todo","name":"To do"},{"id":"done","name":"Done"}],
  "tasks": [{"id":"review","name":"Review design","description":"Check contrast","column":"todo"}]
}
```

Its optional `.schema.json` is:

```json
{
  "columns": [{"id":"string","name":"string"}],
  "tasks": [{"id":"string","name":"string","description":"string","column":"string"}]
}
```

In Product roadmap, select a column to add tasks to it. Turn on **Manage columns**
to rename, move, add or remove columns. Move all cards out before removing a
column. The example keeps `done` for tracking progress, even if you rename it.

Use ⌘I to open the inspector. **Initial** shows starting values, **State**
shows live values and **Schema** shows declared types. Copy acts on the
selected section. On **State**, press ⌘E to edit live JSON. Workspaces
persist the result in SQLite. Standalone previews keep edits in memory.

Adria uses a compact type notation. Every specified object has exactly the
declared keys. Omit the schema file for a page without a type contract.
State supports `string`, `integer`,
`number`, `boolean`, `null`, nested objects, lists such as `["string"]`,
and fixed tuples such as `["string","integer"]`. For example,
`[["string","integer"]]` is a list of name/amount pairs. Nesting is limited
to 12 levels. The native board also checks IDs and column references.

Supply matching initial values before mount. The host checks updates from
callbacks, cross-page writes and patches before committing. To add a required
field, change both the initial values and schema, then reopen the page.
Stateless pages can omit defaults and schema. Without defaults the page receives
an empty object. When a page renders again, it receives the current state.

### Restoring a workspace

To save changes across launches, initialize a directory once and reopen
it with `--workspace`. Only open workspaces you trust.

```sh
./adria --init-workspace my-project examples/counter.js
./adria --workspace my-project
```

On later launches, run just the second command. Edit
`my-project/apps/counter/index.js` for the source
and starting values. On load Adria merges saved fields from `state.sqlite` over those
values. Objects merge recursively; a saved array replaces its starting array
in full, including when it is empty. For example, if `initialState` contains
`{"filters":{"query":"All","page":1},"items":["A"]}` and saved `state` is
`{"filters":{"query":""},"items":[]}`, the page sees
`{"filters":{"query":"","page":1},"items":[]}`. A reset handler can still
read `initialState.filters.query` as `"All"`.

### Custom preview

`savings.js`

```js
export default function Savings({ ui, state, initialState }) {
  const value = state.goal + "%"
  return ui.page()
    .title("Savings")
    .color("mint")
    .wide(true)
    .preview(ui.text(value).size("display"))
    .compact(ui.text(value))
    .detail(ui.column(
      ui.text(value).size("display"),
      ui.slider("goal"),
      ui.button("Reset").onClick(() => state.goal = initialState.goal)
    ))
}

export const defaults = {"goal": 40}
```

Return a component directly for a title-only preview. For a custom page,
start with `ui.page()` and supply `.detail(node)`. The other page modifiers
are optional. Calculate display values from state each time the page renders.
Use integers 0–100 or strings up to 1,024 bytes for scalar control bindings.
Grouped selects can bind indices up to 511.
Each page supports 128 KiB (131,072 UTF-8 bytes) of source, 128 top-level
state fields and 512 nodes across compact, preview and detail. The complete
canvas, including JSON-escaped source, state and views, must fit in 512 KiB.
For large galleries, render only the selected category on each event.

Press ⌘E to edit the script. Applying a page runs its first render on a
draft and validates the result before replacing the current version.
From a workspace, ⌘K opens Genesis. Choose an ACP agent to edit the canvas using Adria's MCP
tools. Focus a page to target it. The agent can inspect linked files,
validate code in the confined worker and save changes to multiple apps.
Each save refreshes the window. Esc stops the run and keeps completed edits.

### Native action protocol

The host stores rendered components as JSON nodes. Scripts embedded in
these snapshots return native updates. Here's a full scene that updates
a computed metric and the preview together:

```json
{
  "title": "Shipping",
  "widgets": [{
    "id": "parcel",
    "title": "Shipping estimate",
    "position": [0,-150,0.5],
    "state": {"weight":8,"cost":0,"base":5,"perPound":3},
    "preview": {"text":"${cost}","size":"display"},
    "detail": {"column":[
      {"text":"Weight: {weight} lb"},
      {"slider":"weight","max":30,"color":"#77d7c4"},
      {"button":"Calculate","onClick":{"script":"return update({state:{cost:Math.min(100,state.weight*state.perPound+state.base)}})"}},
      {"text":"${cost}","size":"display"}
    ]}
  }]
}
```

`state` accepts JSON, including arrays, nested objects, decimals, booleans
and null. Updates merge top-level fields and replace each changed array or object.
Each invocation starts fresh. Only returned changes survive.

For more than one handler, put the JS source in the widget's `program`. Then
`{"script":"publish"}` runs that program with `event === "publish"`. Without a
`program`, the action string itself is the JS source.

| API | Meaning |
| --- | --- |
| `id`, `event`, `state` | Current widget and action snapshot. |
| `widget(id)` | Read `{id,state}` for any widget on this canvas. |
| `update(fields, target=id)` | Merge state, replace a complete view, or change title, position, dimensions, wide or color. |
| `replace(key, node, target=id)` | Replace one uniquely keyed node. Include the same `key` in the new node. |
| `batch(...updates)` | Apply 1–12 updates together after validation. |
| `repeat(rows, render)` | Return a native column of rendered rows or an empty state. |
| `literal(value)` | Convert to text, replacing braces with full-width characters to avoid accidental interpolation. |

For example, a widget with `state.items` and a detail node
`{"key":"results","callout":"No matches","tone":"neutral","align":"center"}` can replace that node while
updating another widget:

```js
const matches = state.items.filter(x => x.open)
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

`./adria` opens the shared demo canvas with all the example pages and scenes.
To try a new page by itself, save this file and run
`./adria --page budget.js`.

`budget.js`

```js
export default function Budget({ui,state,initialState}) {
  return ui.column(
    ui.row(ui.stepper("hours").label("Hours"), ui.stepper("rate").label("Rate")),
    ui.text(state.hours * state.rate).size("display").format("currency"),
    ui.button("Reset").key("reset").onClick(() => Object.assign(state, initialState))
  )
}

export const defaults = {"hours": 8, "rate": 75}
```

The worker rebuilds handlers from the current snapshot, runs a selected
callback and renders the resulting detail tree. Keep render functions pure.
Static callbacks receive automatic keys in render order. Supply a unique,
stable `key` for conditional controls and dynamic lists. Named nodes retain
their native identity within the same parent.

Sliders, steppers, checkboxes, toggles, switches, calendars, date pickers, ratings, radio
groups, selects, segmented controls, Kanban and reorder controls refresh on
change. Number fields refresh on Return. Set `.reactive(false)` to defer a
refresh, for example inside a dialog. Use `.onSubmit(fn)` for text. The SDK
omits unchanged state fields and views from the update. A changed view
is still validated as a whole. Use `widget(id)` for a snapshot of another
page and `share(id,{state:{...}})` inside an event handler for an atomic
cross-page update. Shared native bindings update immediately; computed JS
views rerun on their own events.

The SDK includes `ui.accordionGroup`, `ui.dashboard`, `ui.resourceList`, `ui.resourceDetail`,
`ui.settings`, `ui.masterDetail`, `ui.editor` and `ui.workspace`. See
[sdk.js](scripts/sdk.js) for signatures. Each helper composes the same
[native components](kitmodel/primitives.blood) listed by `./adria --catalog`.

### Common patterns

Use `ui.text` for headings, captions and large values. Use `ui.input` for
both ordinary fields and searches. A table filters as the query changes:

`accounts.js`

```js
export default function Accounts({ ui, state }) {
  return ui.column(
    ui.text("Accounts").size("title"),
    ui.input("query").hint("Search accounts…"),
    ui.table([["Account", "City"], ["Pine", "Oslo"], ["Halo", "Lima"]]).filter("query")
  )
}

export const defaults = {"query": ""}
```

### Field feedback

Use `ui.formGrid(...fields)` inside `ui.form`, followed by a separate
`ui.buttonGroup` for actions. The default two columns stack when each would
get less than 200 points. Set `.columns(3).minWidth(180)` for shorter fields.

For invoices, keep text input as strings and calculate in integer cents.
`ui.toCents(price, quantity = "1")` accepts nonnegative decimal prices with
up to two fractional digits and quantities with up to six. `ui.percentCents`
accepts nonnegative integer cents and a percentage with up to six fractional
digits. Both round half up and return `null` on invalid input, more than
24 characters per decimal, or unsafe integer results. Check for `null`
explicitly so zero remains valid. `ui.formatCents(cents, symbol = "$")`
requires signed safe integer cents and always prints two places.

```js
const subtotal = ui.toCents("19.98", "1.5")
const tax = ui.percentCents(subtotal, "8.25")
return ui.text(ui.formatCents(subtotal + tax)) // $32.44
```

Try `./adria --page examples/billing.js` for a complete validated form.
`ui.form(...children).onSubmit(save)` connects Return and buttons marked
`.submit()`. Use `.required()`, `.email()`, `.maxLength(120)` and
`.validate(value => message)` to block submission. Hidden fields are skipped.
Use `ui.decimal("amount", 2)` with a string binding for signed decimal input.
`examples/directory.js` demonstrates row and bulk actions in `ui.resourceTable`.
`examples/onboarding.js` combines a wizard and tag editor.

Use `.label()` to identify a field and `.hint()` for an example that disappears
when someone types. `.description()` stays visible until `.error()` supplies a
message. Pass an empty string to restore the description. Both accept `{field}`
templates. The message is visual feedback; check the value in your save handler.

```js
export default function Capacity({ui,state}) {
  const error = count => count > 10 ? "Choose up to 10 seats." : ""
  return ui.column(
    ui.number("seats").label("Team size").min(1).suffix("seats")
      .description("Your plan includes 10 seats.").error(error(state.seats)),
    ui.button("Save").variant("primary").onClick(() => {
      if (!error(state.seats)) state.saved = state.seats
    }),
    ui.text("Saved seats: {saved}")
  )
}

export const defaults = {"seats":5,"saved":0}
```

Number fields refresh on Return. The button also checks the current value if
someone clicks Save first. On `input` and `number`, `.prefix("https://")`
and `.suffix("kg")` are literal labels outside the stored value. Keep each
under 49 bytes. On narrow layouts, include essential units in the label too.

### Reusable layouts

For a fixed sidebar and a flexible inspector, give `ui.row` one track per
child after omitting null and false children:

```js
return ui.row(
  ui.sticky(ui.text("Accounts"), list).fillHeight(240),
  ui.column(summary, details).fillHeight(200)
).tracks([260, "1fr"]).minWidth(340).gap(20)
```

Numbers reserve 40–1800 points. Flexible tracks share the remaining width by
weight, e.g. `["2fr","1fr"]` gives the first pane twice as much room. Weights
are integers from 1 to 100. When fixed widths and gaps exceed the parent or
any flexible pane falls below `.minWidth()` (default 88), all children stack
at full width. Ordinary rows still wrap in equal cells. Use `ui.split` for
a user-resizable pair. `.fillHeight(reserved)` sizes its divider, a column's
scroll area or a sticky body's viewport to window height minus 0–4096 points
(default 180, minimum result 48). Include headers and footers in the reserve.

Use `.wrap()` for content-sized groups of text, badges, buttons, icon buttons,
toggles, dropdowns, popovers and dialog or drawer triggers. Items flow left
to right and wrap by measured width. It takes an optional boolean and cannot
be combined with `.tracks()`. Use `.gap(6)` for related chips. For selectable
lists, keep selection in state and show it on the card:

```js
return ui.column(rows.map(item =>
  ui.card(
    ui.text(literal(item.name)).weight("medium"),
    ui.row(ui.badge(literal(item.stage)), ui.text(literal(item.owner))).wrap().gap(6)
  ).key("item-" + item.id).pad(12).variant("plain")
    .selected(state.current === item.id)
    .onClick(() => state.current = item.id)
)).gap(4)
```

`.selected()` defaults to true. Card variants are `surface` (default),
`outline`, `plain` and `tinted`. Selection uses an accent border and tint;
choose a different accent with `.color()`. Include the selected name or
status in text so color is not the only signal.

For pasted data, `ui.fromCSV(text)` returns rows of strings, including the
header. `ui.toCSV(rows)` quotes text and finite numbers. Both require
1–101 rectangular rows and 1–32 columns. Parsing accepts up to 32768
characters. Catch errors, validate the headings and preview rows before a
confirmed import. Spreadsheet programs can evaluate formulas even in quoted
fields; import untrusted columns as text. For typed records use `JSON.parse`
and `JSON.stringify`. These helpers have no file access.

For a CSV export use `ui.code(ui.toCSV(rows)).copyable()`. A click copies
the entire literal string (maximum 32,768 UTF-8 bytes), including quotes
and line endings. Above 2,048 bytes the preview ends in an ellipsis and
the button reads **Copy all**. Keep larger exports paginated. Avoid
per-character loops to measure text or split CSV during rendering.

Start a business page with `ui.container(...sections)` (960-point maximum,
20-point gaps). Use `ui.pageHeader(title,{description,breadcrumbs,actions})`
for section navigation and `ui.statGrid([["Active",8],["Closed",3]])` for
responsive metrics. `ui.tokens()` returns fresh `space`, `type` and `color`
objects. The defaults use 4/8/12/20/28-point gaps, small/body/title/display
type and semantic colors. Use `.maxWidth()` for shorter reading lines.

Choose columns by **available container width**:
`ui.grid(...cards).columns({sm:1,md:2,lg:4}).minWidth(180)`. `sm` is
required; `md` starts at 560 points and `lg` at 900. Omitted counts inherit
the smaller size. Counts are 1–6. The minimum cell width still applies.
The same rules work on `ui.formGrid` and `ui.statGrid`.

For a long toolbar, put the frequent action first. With `.overflow("menu")`,
trailing labeled buttons that do not fit move into **More** in source
order. Their existing callbacks and confirmations still apply. The
leading control can be text, a badge or a search input. `ui.pageHeader`
uses this behavior for labeled buttons. Use `.wrap()` for a separate
row of chips or toggles.

```js
return ui.toolbar(ui.input("term").label("Search orders"),
  ui.button("Create").variant("primary").onClick(create),
  ui.button("Export").onClick(exportRows),
  ui.button("Archive").confirm("Archive selected orders?").onClick(archive)
).overflow("menu")
```

For a list and inspector, initialize `ratio` and `pane` to zero. The
optional `.sidebarWidth(280)` starts the left pane at 280 points (120–900,
clamped to 20–80% of available space). Dragging saves a percentage in
`ratio`. Below the breakpoint, `.mobile("pane")` shows only the list.
Set `pane` to 1 on selection. Back resets it to 0 without clearing the
selected record. Without `.mobile()` both panes stack.

```js
return ui.masterDetail(
  ui.button("Open order").onClick(()=>state.pane=1),
  ui.text("Order details"), "ratio"
).sidebarWidth(280).mobile("pane").breakpoint(660)
```

`ui.resource` supplies create, read, edit, cancel and confirmed delete for
text records. Initialize `mode`, each draft field and the search binding
to `""`, and `selected` (integer ID), `sort` and `page` to `0`. Use an
auto-incrementing integer primary key. Each field needs a distinct string
draft binding. A canceled edit clears the drafts. Other columns are untouched.

```js
return ui.container(ui.resource(db.table("clients"),
  {name:"draftName",email:"draftEmail"},
  {search:"term",sort:"sort",page:"page"}))
```

For local records pass the array's binding name and a `newId(rows)` callback
that returns a unique ID. Use `ui.recordForm(fields,save,cancel)` for custom
validation or non-text fields and `ui.recordDetail(title,groups,...actions)`
for grouped key-value sections. `ui.timeline` displays time and event pairs.
`ui.action(label,run,options)` accepts button options including `confirm`,
`shortcut` and a disabled binding. A canceled confirmation skips `run`.
External writes still require a grant and confirmation.

`ui.dataGrid(rows,columns,options)` accepts string field names or
`ui.tableColumn` definitions and resourceTable options. Add `search:"term"`
and `filters:[["stage","Stage",["All","Open"]]]` to show `ui.filters`
with removable chips. Index zero means all. Apply the stage filter to the
data yourself. For `ui.bulkActions(rows,selection,actions)` use the same
source array as the table; selections are comma-separated one-based source
positions. Each action takes `{label,run,confirm}` and receives the selected
records. Clear selection when changing the underlying rows.

For a narrow pane use `ui.table(rows).breakpoint(480)` or pass
`{breakpoint:480}` to `ui.resourceTable` or `ui.dataGrid`. Below that
width each record shows labeled fields with its actions underneath.
Sort controls stay above the records. Filtering, paging, custom cells,
bulk selection, editing and one-based source positions are unchanged.
Column resizing is available in the wide layout. The breakpoint accepts
200–1800 points. `ui.dataGrid` defaults to 112 points per column for
four or more columns. Plain tables keep columns unless you opt in.

`ui.toolbar(ui.badge("8 tickets"), ui.button("Refresh").onClick(refresh))`
uses measured widths, with the title or badge on the left and actions on
the right. A string title also works. The two groups wrap when needed.
The shell displays the page title. Avoid repeating it in the toolbar.
MCP `inspect_layout` reports repeated headings and likely wrapping under
`warnings`, and cosmetic padding suggestions under `hints`.
For forms use `ui.formGrid` and put submit actions below the fields.

#### Scrollable panels and sortable lists

`ui.scroll(...panels).horizontal().width(260).height(400)` arranges panels
side by side. Scroll sideways with a trackpad, Shift + wheel or the scrollbar.
Give a `ui.column()` its own `.width()`, `.minWidth()` or `.maxWidth()` to
override the default panel width. Set `.height()` on a column for independent
vertical scrolling. `ui.sticky(header, body, footer)` keeps the optional
footer and the header outside the scrolling body. Cards, sections, rows and
columns accept `.onClick(fn)`.

To build a board from scratch, initialize `state.lists` to
`[{"id":"Inbox","items":["Read brief"]},{"id":"Done","items":[]}]`:

```js
const move = ({ item, source, from, target, to }) => {
  state.lists.find(list => list.id === source).items.splice(from, 1)
  state.lists.find(list => list.id === target).items.splice(to, 0, item)
}
return ui.scroll(state.lists.map(list =>
  ui.sortable(list.items, item =>
    ui.card(ui.text(literal(item))).pad(10)
      .onClick(() => ui.dialog(ui.text(literal(item))).title("Details").secondary("Close"))
  ).id(list.id).header(ui.text(literal(list.id))).group("jobs")
    .itemHeight(64).onMove(move)
)).horizontal().width(260).height(320).key("jobs")
```

Each horizontal scroll is a drag scope. Use the same nonempty `.group()`
to allow moves between lists. Within one list no group is needed. `source`
and `target` are list IDs and `from` and `to` are zero-based indices, with
`to` measured after removal. The callback owns the data change. For explicit
drag sources and targets use `ui.dropZone(id, ...children)` with children
created by `ui.draggable(record, component)`. A destination `.onDrop(fn)`
receives the same event and takes precedence over the source `.onMove(fn)`.
An empty zone accepts drops too. See `examples/pages/Board.js` for SQLite.

Use `ui.moveItem(sourceArray, from, targetArray, to)` inside actions to move
and return a record. Pass the same array twice to reorder. Invalid indices
throw before removal. Add `.onColumnMove(({id,from,to}) => ui.moveItem(state.lists,from,state.lists,to))`
to the horizontal scroll or Kanban for draggable headers. The callback owns
the reorder. Alternatively `ui.sortable(columns, lane => ui.sortable(...).header(...))`
with `.horizontal().onMove(({item,id,from,to}) => ...)` sorts the outer columns.
Only row moves can authorize writes. Put `.confirmMove("Update issue?")`
on the scroll or list for a granted write in `onMove` or `onDrop`. Same-column
reorders also prompt; skip remote status updates for `source === target`.
Cancel, Escape, outside drops and unchanged drops skip the callback. Throw
on failure to discard local edits. Check remote state before retrying.

`.dragHandle()` on a list restricts dragging to the left grip; omit it
to drag anywhere on a card. `.fillHeight(240)` on a scroll or Kanban uses
the viewport height less 240 points for surrounding controls (default 180),
with at least 48 points for the scrolling body.

For read-only component rows use `ui.virtualList(items, render).itemHeight(80).height(320)`.
List renderers receive `(item, index)`. Rows have a fixed height (24–1000
points) and grouped lists share dimensions. Only visible rows are mounted;
ordinary serialized components still count toward the 512-node page budget.
For large custom boards, compile one display template per nonempty list:

```js
ui.sortable(issues, row => ui.card(
  ui.text(row.title).weight("medium"),
  ui.row(ui.badge(row.priority), ui.text(row.assignee))
)).virtual(["title", "priority", "assignee"]).itemHeight(96)
  .onItemClick((issue, index) => ui.drawer(ui.text(literal(issue.title))).secondary("Close"))
```

`.virtual()` infers fields from the first object. Prefer explicit fields to
limit the snapshot size. The template receives field placeholders. Pass them
directly to `text`, `badge` or `avatar`; precompute fallback values, formatting
and derived strings before rendering. Use static styling and no nested actions.
The list's `onItemClick` gets the original record and zero-based row index.
The same template API works with `ui.virtualList(items, render)`. Only visible
rows are instantiated. Data still counts toward the 512 KiB snapshot limit.
For large datasets `ui.sortable("tasks").bind("columns")` uses the compact
record format and has the same API as `ui.kanban("tasks").bind("columns")`.

#### Layout helpers

To keep records near the top on phones, wrap optional charts in
`ui.accordion(charts).label("Spending breakdown").bind("summaryOpen").breakpoint(600)`.
Initialize `summaryOpen` to `0`. Below 600 points the heading toggles
the charts. At 600 points and above the charts appear without the heading.
Resizing leaves the numeric binding unchanged. Choose a breakpoint from
200 to 1800 points. Omit it for a collapsible section at every width.
Keep errors, empty states and primary actions outside the accordion.

| Helper | Inputs and result |
| --- | --- |
| `ui.dashboard(metrics, ...sections)` | A row of metric nodes above the remaining sections. |
| `ui.responsive(minimum, ...children)` | Wrap a row of components when each would have less than `minimum` points. |
| `ui.component(build)` | Return a reusable function that calls `build(props, {ui, state, db, literal, notify})` and checks its result. |
| `ui.emptyState(title, description, ...actions)` | Center a title and description in a card. Pass buttons or dropdowns to offer a next step. |
| `ui.accordionGroup(...items)` | Group `ui.accordion(content).label("Heading").bind("open")` sections with dividers. Give each a numeric binding: `1` starts open, `0` closed. Accepts an array too. |
| `ui.resourceList(filters, grid, ...footer)` | Filter nodes in a toolbar, then a table or grid and optional footer nodes. |
| `ui.resourceDetail(title, properties, related)` | Heading, array of key/value pairs and one related content node. |
| `ui.settings(groups)` | Each `[label, ...fields]` becomes a labeled section. |
| `ui.masterDetail(list, body, bind)` | A resizable split. `bind` names an integer percentage field. |
| `ui.editor(actions, document, inspector, bind)` | Toolbar actions above a split editor and inspector. |
| `ui.workspace(bind, pages)` | Sidebar with one entry per property in a label-to-node object. `bind` stores the selected index. |

For example, initialize `tab:0` and `alerts:1` in state and return this
workspace from a page function:

```js
return ui.workspace("tab", {
  Overview: ui.dashboard([ui.kpi("24"), ui.kpi("96%")], ui.text("Weekly totals").size("small")),
  Preferences: ui.settings([
    ["Notifications", ui.switch("alerts").label("Weekly summary")]
  ])
})
```

### Trust boundary

- Adria launches itself with `--worker` in a separate process.
  [The build](scripts/build-worker.mjs) pins upstream PsychoScript
  and uses its pure Blood core with zero OS capabilities. The interpreter
  receives the snapshot through a JSON binding. The default worker registers
  no host functions. Connected pages use a separate VM in the same worker.
  Their only callback suspends execution for a permission check by the
  bundled protocol code. Blood handles HTTP, TLS, subprocesses and SQLite.
- Programs can read **all widget state on this canvas**. Do not put
  secrets in the workspace. Your agent can read user-entered text, approved
  filenames, programs and data when working on a request.
- No filesystem, network, shell, imports or OpenCode tools are provided to
  interpreted code. Programs can update existing widgets. They cannot launch
  another script, send a prompt, select a file or remove a widget directly.
  A new button or input action still needs user interaction.
- One persistent worker handles successive events. Each runs in a fresh VM;
  another fresh VM normalizes its output. Workspace refresh releases the worker.
  Native page mounts, loaders and normalization have a 350 ms timeout.
  A page callback has 700 ms for its two renders: binding the action and
  rendering the result. Standalone WASM uses two million interpreter steps
  for one render and four million for a callback. Each page VM has a 32 MiB
  interpreter heap limit and a 512 KiB update limit. Worker requests allow
  576 KiB including the envelope.
  The client aborts the worker after three seconds
  per request. These limits do not cap total process memory.
  Use `onSubmit` for expensive work. The UI blocks further edits
  while an action is pending. Input already entered remains if an action fails.
- The `console` evaluates an expression in PsychoScript. Its only output is
  a serialized result in the named text field. It has no system command access.

## Additional component reference

`./adria --scripts --catalog` prints a standalone component reference. See
[gallery.mjs](scripts/gallery.mjs) for authoring examples and run
`npm run examples` to regenerate the studio and calendar scenes from that source.
For a local scheduler with month navigation, day selection and event creation
and removal, run `./adria --scripts --scene examples/schedule.json`.

### Layout, controls and events

| Keys | Usage |
| --- | --- |
| `card`, `row` | Group fields and actions in cards with `pad` and `radius`. Use a row for a toolbar and choose `minWidth` to control wrapping. |
| `appShell`, `split`, `sticky` | Shell uses a narrow leading pane. Split uses `bind` for a draggable percentage (20–80). Sticky takes a header, a scrolling body and an optional fixed footer. |
| `sidebar` | Child views and matching `options`, `bind` to the selected index. Collapses to a choice grid below `breakpoint`. |
| `dialog` | `label` opens the dialog. Set `title` for a different heading. Style the trigger with `variant` and `size`. Click the backdrop to close, or use `.dismissible(false)` to ignore outside clicks. The × and Escape always dismiss it. Use `.primary(ui.button("Submit").onClick(save)).secondary("Cancel")` or pass a second button to `.secondary()`. Set `actionsAlign` to `right` (default), `left` or `split`. Inputs update their bindings immediately. Use draft fields to keep edits separate until submission. |
| `drawer` | A full-height flyout that slides in from the right. Takes the same trigger, `dismissible` and footer options as `dialog`. Its body scrolls independently of the footer. |
| `dropdown`, `buttonGroup` | Use `ui.dropdown(buttons).label("More")` for an action menu. `ui.buttonGroup` joins buttons, icon buttons and dropdowns into a compact control. |
| `popover`, `contextMenu` | Pass children and set `.label("Options")` for the trigger. Both open beside the trigger. Context menus also respond to a right-click. |
| `hoverCard`, `tooltip` | Shortcuts for a labeled info icon with floating content. Use `.onHover(ui.popover(content))` on an existing component to choose your own trigger. |
| `iconButton` | Lucide or system icon name plus `onClick`. Use `.label("Delete")` to name the action. Buttons accept numeric `disabled` and `loading` bindings. |
| `select` | Supply strings or groups such as `.options([{label:"Product",options:["Design","Engineering"]},{label:"Insights",options:["Research"]}])`. Search filters option names without changing their indexes, so Research is always 2. Use `.searchable(false)` to hide search. |
| `combo`, `command` | Filter `options` using a string binding. Combo writes the choice to the query. Command sets a separate numeric `bind` index. |
| `multiSelect`, `transfer`, `reorder` | String binding with comma-separated zero-based indices into `options`. |
| `datePicker` | Open a calendar beside the field. Browse months with ‹ › and years with « ». Choose a day to write `YYYY-MM-DD`. Escape or an outside click cancels. All date popovers support `hint`, `year` and `month` for empty fields. Use `.reactive(false)` to defer a page refresh in a dialog. |
| `dateTimePicker` | `ui.dateTimePicker("start").label("Starts at")` combines a calendar and 24-hour time. Apply writes a local value such as `2026-12-15T14:30` without a time zone. |
| `dateRange`, `monthPicker` | Choose two dates in either order for `YYYY-MM-DD/YYYY-MM-DD`, or a month for `YYYY-MM`. |
| `timePicker` | String binding `HH:MM`; hours and minutes have steppers. |
| `colorPicker`, `swatch` | Choose a semantic accent in a string field; show it with `ui.swatch("{tone}")`. |
| `kpi`, `delta`, `spinner` | Text payloads; optional label on the first two. |
| `callout` | Text with optional `label` and `tone`: `info`, `success`, `warning`, `error` or `neutral`. Use `neutral` with a sender label for messages, or center the text for an empty state. |
| `console`, `jsonViewer` | Console takes a string expression field and separate string output `bind`. JSON viewer takes `"state"`, numeric expansion `bind`, and displays up to 250 lines. |

In a native snapshot, `dimensions:[width,height]` overrides canvas widget size (180–900 by 100–700).
Use `[]` to restore automatic sizing. `drop` names a string field to receive
the ID of a widget dropped onto this one. The dragged widget returns to its
origin. Colors accept `#RRGGBB`. Containers with `height` accept 48–1,000
points, `breakpoint` 200–1,800, `pad` 0–64 and `radius` 0–60.

Use `ui.badge("Beta").onHover(ui.popover(ui.text("Early access")).height(64))`
to float content beside a component. Move into the popover to use its controls.
Click or tap a static trigger to pin it. A button keeps its own click action.
For behavior alone, `ui.text("Orders").onHover(() => state.section = "Orders")`
runs once per pointer entry. Keep essential actions available by click or keyboard.

`onClick` can be an ordered array of up to 12 actions. All except the last
must be `set`, `toggle`, `clear`, `increment` or `toast`. Earlier changes are
immediately visible to later actions. Use a script `batch` for atomic changes.
`{"toast":"Saved"}` adds a dismissible message to a stack of three.
For an undo action, use `{"toast":"Archived","undo":{"set":"archived","to":0}}`.
The undo object accepts a single `set`, `clear`, `toggle` or `increment` action.
An optional `progress` field names a numeric binding displayed as a live percentage.
Navigating away clears the stack.
`input` and `number` accept a single `onSubmit` (Return) or
`onChange` action. `switch`, `toggle`, `checkbox`, `calendar`, `datePicker`, `dateTimePicker`, `dateRange`, `monthPicker`, `rating`,
`stepper`, `select`, `radio`, `segmented` and `slider` support
`onChange`; the slider fires it on release.

### Records, planning and charts

- **Table:** `selection` binds comma-separated one-based row IDs. The header
  checkbox selects all matching records. `visible` binds zero-based column
  indices, `widths` binds comma-separated weights (40–300). Drag a header
  divider and release to update its weight. `expanded` supplies one detail
  string per record and needs a selection `bind`. `.editable(true)` enables
  inline editing of cells containing one string binding, e.g. `"{owner}"`.
- **Sheet:** string binding of pipe-separated cells in row order. `options`
  lists headings; `limit` sets the initial row count. Up to six columns,
  96 displayed cells, 1,024 bytes total. Calculations use explicit actions.
- **Kanban:** `ui.kanban("tasks").bind("columns")` binds an array of tasks
  and one or more columns. The board renders a window of cards and columns.
  Scroll each column independently. On wide boards, scroll sideways, use
  Shift + wheel or drag the bottom scrollbar. There is no Kanban-specific count
  limit; the full data still has to fit in the 512 KiB update budget.
  Each record needs a name and a nonblank string ID unique within its array.
  External IDs can include spaces, punctuation and Unicode. Tasks reference
  a column by ID and can include a description. Dropping a card updates its
  column and array position, preserving extra fields. Escape or dropping
  outside cancels. `onChange` runs once on a changed drop.

  For query results or filtered boards pass two arrays directly:
  `ui.kanban(tasks).bind(columns)`. Show an empty state until there is at
  least one column. This form leaves inputs untouched and requires
  `onCardMove` to enable dragging. Persist an override by task ID in the
  callback and apply it when computing the next view. For example,
  `state.moves = [...new Map(state.moves).set(task.id, toColumn)]` saves
  status locally. Track order separately for same-column reorders.
  Use `.onColumnMove(({from,to}) => ui.moveItem(state.columns,from,state.columns,to))`
  for a bound column array, or save the reordered IDs for derived columns.

  `onCardMove` receives `{task, fromColumn, toColumn, fromIndex, toIndex}`.
  The task includes its extra fields and new column. Column values are IDs;
  indices are zero-based within each column, after removal for `toIndex`.
  With string bindings the worker stages the move before calling the handler. A successful handler
  runs any explicit `onChange` callback next. Throw or reject to discard local
  changes. Unchanged drops and canceled confirmations run neither callback.

  For Linear, check the granted issue-update tool and its argument schema
  first. Use real workflow state IDs as column IDs, or map to them. Here
  `updateIssue` is an app helper that calls the granted write tool and
  throws if the service reports failure:

  ```js
  ui.kanban("boardTasks").bind("boardColumns").key("issues")
    .confirmMove("Move this issue?")
    .onCardMove(async ({ task, fromColumn, toColumn }) => {
      if (fromColumn === toColumn) return
      await updateIssue(task.id, toColumn)
    })
  ```

  `confirmMove` prompts on every changed drop, including local reorders.
  A read grant alone cannot update the remote issue. If a response is lost,
  verify the remote status before retrying.

  `onCardClick` receives the full task and its zero-based index in the tasks
  array. Use it to navigate, update state or return a temporary details dialog:

  ```js
  ui.kanban("tasks").bind("columns").key("board")
    .onCardClick(task => ui.dialog(
      ui.text(literal(task.description || "No description"))
    ).title(literal(task.name)).secondary("Close"))
  ```

  The dialog opens only for the person who clicked. For an edit form with
  its own JavaScript callbacks, navigate to a linked page from `onCardClick`.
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
monospaced editors; `richText` handles bold and italic Markdown.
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

### Browse records

Open a JSON file you select explicitly, a public HTTP endpoint or a trusted
HTTPS endpoint that requires a bearer token:

```sh
node scripts/data-feed.mjs browse ./accounts.json --file
node scripts/data-feed.mjs browse "$RECORDS_URL"
node scripts/data-feed.mjs browse "$PRIVATE_URL" --token
```

The launcher opens a temporary read-only view and loads records asynchronously.
It shows loading, empty and error states. Search and sort operate on the
loaded records. Pages show eight rows. Use an array of up to 100 flat objects
with up to eight columns and 256,000 bytes total. The HTTP timeout is eight
seconds. The viewer deletes its temporary scene on normal exit.

`--token` reads a hidden value in an interactive terminal. Only use an
endpoint you trust. The launcher includes the token in the HTTPS Authorization
header and refuses redirects. Keep secrets out of URLs, scripts and records.
Returned data can be displayed, inspected and shared with your agent. The
interpreter cannot choose files, provide an endpoint or request credentials.
