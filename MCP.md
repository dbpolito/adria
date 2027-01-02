# Author an Adria workspace over MCP

Adria has two MCP roles. Apps use the [desktop connections](APPLICATIONS.md#connected-pages-desktop)
to query external services. The **authoring server** lets an agent build and
edit those apps. Both roles run in the same executable.

## Connect a client

Use an existing workspace or create a blank one once:

```sh
./adria --init-workspace team
```

Configure a local **stdio** server in the client. For OpenCode V2, add this
entry to the project's `opencode.json` under `mcp.servers`. Replace both
paths with absolute paths. On Windows use `adria.exe`.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "adria": {
        "type": "local",
        "command": ["/path/to/adria", "--mcp", "--workspace", "/path/to/team"]
      }
    }
  }
}
```

The client starts and stops the server. There is no listening port, HTTP
endpoint or additional daemon. `--workspace` defaults to `Adria.workspace`
in the client's working directory. The server requires an initialized
workspace. To use a custom connection profile, pass `--tools /path/to/tools.json`
after `--mcp` and use the same file with the desktop.

Check `opencode mcp list`. Ask the agent:

> Read Adria's authoring guide and canvas. Add a counter with an Add button,
> validate it, place it next to the existing widgets and check the rendered result.

The [skill](.agents/skills/adria/SKILL.md) ships as the MCP resource
`adria://authoring/skill` and via `get_guide`. For automatic discovery
in another project, copy that file to `.agents/skills/adria/SKILL.md` there.

## Embedded reference

`get_guide({})` returns the skill, the original `topics` title list and
an `index` with a stable `id`, `title` and `summary` for each entry.
Use `get_guide({topic:"list"})` for the index alone. Existing calls with
headings such as `Application tables` still work.

| Look up | MCP | Terminal |
| --- | --- | --- |
| First page | `get_guide({topic:"overview"})` | `adria guide` |
| Events and live bindings | `get_guide({topic:"state"})` | `adria guide state` |
| Linked files | `get_guide({topic:"pages"})` | `adria guide pages` |
| Tables and migrations | `get_guide({topic:"database"})` | `adria guide database` |
| MCP and REST queries | `get_guide({topic:"integrations"})` | `adria guide integrations` |
| Sandbox limits | `get_guide({topic:"psychoscript"})` | `adria guide psychoscript` |
| Button API and example | `describe_component({name:"button"})` | `adria guide ui.button` |

Append `--json` to a CLI lookup to get the same structured result as MCP.
`get_guide({topic:"ui.button"})` also returns the component reference.

For a custom board, look up `ui.sortable` and `layouts`. The example
uses virtual rows and draggable headers. In `simulate_action`, append
`:column:row` to `onItemClick:key`, `:from:to` to `onColumnMove:key`,
or `:source:from:target:to` to `onMove:key` and `onCardMove:key`.
All positions are zero-based. Simulation cannot authorize external writes.
Modifier signatures use argument names; read the description for accepted
values. The example `source` includes required defaults. The link demo also
needs a destination widget. Use `adria guide ui.page` for the page builder.

## Genesis

Genesis is Adria’s workspace for building and editing apps with an AI agent.
Adria Desktop uses the [Agent Client Protocol (ACP)](https://agentclientprotocol.com/protocol/session-setup)
to talk to your chosen agent. The agent uses MCP to work on the canvas.
The desktop supplies the MCP configuration automatically. You can skip
the client setup above if you only use Genesis.

1. Install one agent or adapter and sign in with that tool. Make sure its
   command is on the desktop app's `PATH`. Configure a tool-capable default model.
2. Open a workspace, press ⌘K or Ctrl+K, and click the agent name beside
   **Genesis**. Select a preset or a custom command. Adria remembers the choice
   in `~/.adria/selected-agent`.
3. Try “Add a linked settings page to this app and validate both pages.”
   The focused page tells the agent where to start. It can edit the whole workspace.
4. Opening Genesis or switching agents starts ACP session setup. When the
   agent advertises models through ACP config options, you can select one
   before your first message. Setup sends no prompt. Reopen Genesis to
   continue the conversation.

Click the agent or model to search its dropdown. Switching agents starts a
new chat and keeps your draft. New messages appear at the bottom.
Scroll up to read earlier replies without following new messages. Choose **View
error** on a failed call to review the error, then **Copy error** to share it.
Check the text for private information first.

To share a failure from the standalone desktop app, open **Genesis → Diagnostics**
after the turn finishes. Review the report and click **Copy diagnostics**.
It includes the latest 100 events from this launch, with elapsed time, workspace
revision, app IDs, tool activity and error summaries. It excludes chat messages,
source files, tool arguments and query results. Copy it before quitting, especially
in `--showcase`. Adria keeps this history in memory and sends nothing automatically.

| Preset | Command | Install separately |
| --- | --- | --- |
| OpenCode (default) | `opencode acp` | OpenCode V2 |
| Codex | `codex-acp` | `@agentclientprotocol/codex-acp` |
| Claude Code | `claude-agent-acp` | `@agentclientprotocol/claude-agent-acp` |
| Gemini | `gemini --acp` | Gemini CLI |

For another ACP v1 stdio agent, create `~/.adria/agents.json` and restart
Adria. Use a unique name of up to 24 bytes and one array element per argument.
On Windows use `%USERPROFILE%\.adria\agents.json`. For a JavaScript adapter
without a native executable, supply the runtime and absolute script path.

```json
{
  "My agent": ["/absolute/path/to/my-agent", "--acp"]
}
```

Adria runs the selected command directly, without a shell. Only add trusted
executables. Keep credentials out of arguments, which are visible in the
picker. Agents run in a temporary directory and receive the workspace's
`--mcp --agent` server, which excludes `delete_app`. The OpenCode preset
also requests an allowlist of Adria tools through its local configuration.
Other agents can have their own filesystem, shell and network tools.
**ACP is not a sandbox.** Review the agent's permissions before connecting.
Prompts and workspace data may reach its provider and history.

Adria offers **Allow once** and **Decline** for ACP permission requests
with a one-time option and a short description. Unsupported requests are
declined. Adria provides no ACP terminal or file operations. **New chat**,
switching agents and closing the window end the local session. Adria does
not reload a previous chat on startup.

Use **Select element** to add a component path from the current page to
the prompt. Press Enter to send or ⌘Enter (Ctrl+Enter on Linux and Windows)
to insert a line break. The prompt grows to six lines and then scrolls.
Drag across a draft or a chat message to select text and copy it with
⌘C or Ctrl+C. Consecutive tool calls appear under a summary between replies.
Expand the summary, then a call to see its status and details. Failed calls
are counted even while collapsed. Click the dimmed area outside Genesis to
close the panel and keep your draft. During a run, this works like **Hide**
and the agent keeps working.
**Changes** opens the latest diff. **Retry** puts the last request back in the editor. Switching between
**Allow edits** and **Read only** starts a new session and changes the
Adria MCP tool catalog for every harness. The harness's own tools remain
subject to its own policy.

Each writable Genesis turn starts with a private workspace backup. See
[checkpoints and undo](GUIDE.md#checkpoints-and-portable-workspaces).
Standalone MCP clients can use `--backup-workspace` before editing.
Watch the canvas update as tools save changes. Stop or Esc ends the run;
the same happens after ten minutes. Completed writes stay saved, including
when a later step fails. Inspect the result before retrying. To continue,
ask for just the remaining changes.

## Watch changes

Open `./adria --workspace /path/to/team` before or after starting the agent.
Every successful write goes through Adria's workspace persistence code.
After saving, the server atomically updates `.adria-revision` with just the
revision number. The desktop checks roughly every 200 ms, reads the workspace
and remounts changed pages. It keeps the current selection by ID. The signal
doesn't contain code, state or credentials.

Refresh waits for active edits, dialogs and pending work to finish. If
another writer won a race, Adria rejects stale saves. Preserve any unsaved
local edits before reopening a conflicted workspace. If a tool reports
`saved: true, notified: false`, the edit is on disk; reopen the workspace
instead of repeating the write. Direct filesystem edits don't publish an MCP
revision. Use a local filesystem and back up the workspace before bulk edits.

## Tool reference

Start with `get_canvas`. Supply the current integer `revision` for each
write. Each successful write returns a new one. On a conflict, reread the
affected files and merge before retrying. In OpenCode's Code Mode:

```js
const {revision} = await tools.adria.get_canvas({})
const source = `export default function Hello({ui}) {
  return ui.page().title("Greeting").detail(ui.text("Hello"))
}`
await tools.adria.validate_app({source})
const saved = await tools.adria.create_app({revision, source})
return await tools.adria.render_app({id: saved.id})
```

| Task | Tools |
| --- | --- |
| View, rename, move or resize | `get_canvas`, `update_canvas` |
| Read or edit JavaScript and linked files | `get_app`, `create_app`, `update_app`, `edit_file` |
| Copy a page or remove an item | `duplicate_app`, `delete_app` |
| Manage declarative tiles | `add_widget`, `update_widget` |
| Inspect or patch UI bindings | `get_state`, `update_state` |
| Inspect SQLite tables and migration history | `database_schema` |
| Test a proposed change or inspect a saved view | `validate_app`, `render_app` |
| Discover available integrations and schemas | `list_connections`, `describe_tool` |
| Learn the API and find working code | `get_guide`, `search_components`, `suggest_components`, `describe_component`, `get_patterns`, `list_examples`, `get_example` |

`get_app` returns the entry as `source` and linked files as `files` with
`path` and `content`. Submit a new import and its page in one `update_app`.
To reuse a component, pass `{"path":"pages/Heading.js","fromApp":"directory"}`
instead of supplying `content`. This copies the linked file into the target
app. Future edits stay local to each copy. Use `ui.component(Heading)(props)`
to render it. The source app must already import the file.
Append migrations in the same way. Existing migration contents are immutable.
Removing an import unlinks its file; existing files are protected against
accidental replacement. `duplicate_app` runs the copied migrations on a fresh
app ID. `delete_app` requires `confirm: true`. It removes the tile and live
bindings while retaining files and tables; the old ID remains reserved.

`validate_app` and `render_app` return component trees. External queries
stay deferred. Additional checks run with external tools disabled:

- `simulate_action({id,action:"onClick:add",state:{n:9}})` runs a script
  callback from the rendered tree. Bindings and SQLite changes are temporary.
  If the callback calls `notify()`, the result includes a `notification`
  field such as `"count: Total: 10"`. Simulation never sends a desktop alert.
- `test_workflow({id,steps,fixtures})` runs 1–16 `simulate_action` callbacks
  against one temporary snapshot. Each step takes `action`, optional `state`
  and optional assertions on the result. `expectText` matches a literal
  substring in detail JSON. `expectState` checks the listed top-level
  bindings against JSON values (object key order matters). `expectCounts`
  checks row counts for up to 16 of the app's own SQLite tables. For example,
  use `{action:"onClick:add",state:{draft:"Sample"},expectText:"Count 1",
  expectState:{draft:""},expectCounts:{notes:1}}` on an empty notes fixture.
  A mismatch reports the step and failed check without printing the values.
  A step with a `state` patch renders the patched bindings before checking
  whether its action is available, including conditionally rendered buttons.
  SQLite writes are visible to later steps. Failure aborts the run. Success
  returns `completed` and the final `widget`. Neither path persists changes.
  No confirmation bypass or external calls are available.
- `preview_changes({id,source,files,position,dimensions,wide})` validates an
  edit offline and returns a source and layout diff (12,000 bytes maximum),
  `truncated`, the proposed layout and `createdTables`. Each new table lists
  `migration`, `name`, `columns` (types), `bound` and `readers` (app IDs
  receiving read access). An empty readers list means private. Integration
  grants are managed separately. Layout changes use `update_canvas`.
- `inspect_component({id,key})` takes the original key, including punctuation
  or Unicode. For `simulate_action` and `test_workflow` copy the rendered
  script, which percent-encodes the key. Inspection returns the node as `node`;
  omit `key` for the whole detail. Like `render_app`, it can expose private data.
- `measure_app({id})` returns `mountMicros` including worker startup,
  `widgetBytes`, `detailNodes`, `depth`, `actions` and `accessibility`
  label suggestions. Counts cover the main detail tree, headers and footers;
  virtual rows and custom cell contents are not expanded.
- `audit_app({id,width,height})` combines those metrics with `inspect_layout`.
  A hint reports when the earliest measured table, board or scrolling pane
  begins below the viewport. This checks direct containers, columns, tracked
  rows, cards, sections, accordions, sticky layouts and split panes. Other
  compositions may need screenshot inspection. To fold optional charts on
  phones, use `ui.accordion(charts).label("Summary").bind("open").breakpoint(600)`
  with `open:0`. Wider panes show the contents inline.
  Custom hex text colors are checked against both themes' default paper
  or card surface. Inspect tinted backgrounds separately.
  These offline tools accept query `fixtures`. Check action behavior separately.
- `get_patterns({})` lists pattern names; pass `name` for a complete example.
  `suggest_components({query:"invoice"})` ranks up to eight builder names.
- `get_errors({})` checks current mounts. Supply `id` to isolate one page.
- `inspect_layout({id,width:420})` returns `warnings` for layout risks such
  as repeated headings, wrapping and table width, plus cosmetic `hints`
  for pill padding, likely intentional stacking, nested surfaces and
  crowded actions. Split checks use the visible pane and its actual width.
  Check the screenshot before adjusting the layout.
- `screenshot_app({id})` and `screenshot_canvas({})` return PNG image content
  from the Metal renderer on macOS and a software preview on Linux and
  Windows. The software preview draws shapes, strokes and text; gradients,
  icons, media, fonts and overlapping layers can differ. Images may show private
  data. The viewport defaults to 1080 × 790; pass `width` and `height` to resize.
  `render_app` and `screenshot_app` accept a temporary `state` patch, for
  example `{id,state:{term:"missing"}}`. No bindings or revisions are saved.
  Use `screenshot_app({id,light:true,scrollY:600})` for a light preview
  below the fold. `scrollY` is an integer in points (0–1000000), clamped
  to the end of the page. Nested scrolling panes stay at their initial position.

For offline checks, `validate_app`, `render_app`, `simulate_action`,
`inspect_layout` and `screenshot_app` accept an optional `fixtures` argument:

```json
{"tools":["support.list"],"queries":{"tickets":{"data":[{"subject":"Late shipment"}]}}}
```

Supply synthetic results keyed by the exact query key after the loader's
transformation. Use `{"error":"Offline"}` for failure or omit the key for
loading. `queries` is required. Optional tool names satisfy presence checks
only. The sandbox skips loaders and rejects tool calls. Fixtures expire after
one call; they cannot grant access, confirm writes or be supplied on saves.

For CSV text exchange inspect `fromCSV` and `toCSV`. Named backups and diffs
are host CLI commands (`--checkpoint` and `--diff-checkpoint`, see README).
For responsive panes see `describe_component` for `row` (`tracks`),
`column`, `sticky` and `split` (`fillHeight`). Audit both sides of the
stacking threshold with `audit_app` and `screenshot_app`.
Inspect `row` for measured `.wrap()` groups and `card` for `.variant()`
and `.selected()` on interactive list items.
See `toolbar` for `.overflow("menu")`, `grid` for `.columns({sm:1,md:2,lg:4})`
and `masterDetail` for `.sidebarWidth(280).mobile("pane")`.
Check `table` for `.breakpoint(480)` or pass `breakpoint:480` to
`resourceTable` to show labeled records in narrow panes.
For CSV and literal source inspect `code`. Its `.copyable()` modifier
previews the first 2048 UTF-8 bytes and copies up to 32768 bytes on click.
For CRUD see `get_guide({topic:"layouts"})` and `describe_component` for
`resource`, `dataGrid`, `filters`, `bulkActions`, `recordForm`, `recordDetail`
and `action`. For page composition see `tokens`, `container`, `pageHeader`,
`statGrid` and `timeline`.

`search_components` checks names first, then behavior descriptions if no
names match. Try `money` or `retry`.
Use `describe_component` or `get_guide` for `ui.queryView` (loading, empty,
error and retry), `ui.toolbar`, `ui.formGrid`, `ui.toCents`, `ui.percentCents`
and `ui.formatCents`. Field-specific validation errors include accepted
values for alignment, color, spacing and grid columns.

Check live services in the desktop. With `list_connections` and `describe_tool`,
omit `id` to inspect default grants for a future app. Supply a saved ID to
check its effective grants. Tool paths use `server.tool` without a `tools.` prefix.
Offline fixtures bypass persistent query results. For live reads see
`get_guide({topic:"integrations"})` for `cacheFor`, stale data and retry.
The host cancels outstanding HTTP reads for superseded queries. Already
running local commands may finish; obsolete replies are ignored.

## Desktop overlays

On request, a writable local stdio session can open up to four interactive
panels on the **server's desktop**. No tray process is needed. Choose one
input per call: a saved `id`, a Kit `content` node, or a standalone page
`source` without imports.

```js
await tools.adria.show_overlay({name:"count", id:"counter", anchor:"top-left", x:80, y:120, glass:true, preview:true})
await tools.adria.show_overlay({name:"note", content:{text:"Build complete"},
  anchor:"bottom-right", width:320, height:160, seconds:30})
await tools.adria.show_overlay({name:"tasks", anchor:"center",
  source:'export default function Tasks({ui}) { return ui.text("Review pull requests") }'})
await tools.adria.list_overlays({})
await tools.adria.close_overlay({name:"note"})
```

Use a corner (`top-right` by default) with inward offsets in logical points
(12 by default), or `center` without offsets. The default size is 420 × 320.
Placement targets the display under the pointer where supported. Wayland
compositors control display selection and may override placement and stacking.
The result reports requested geometry. A graphical session is required.

Set `glass:true` for a translucent background and native macOS desktop blur.
Other desktops use a tint with compositor-dependent transparency.
Set `preview:true` to start with the app's canvas preview (up to 152 points
high initially). Drag the bottom-right corner to resize it for this session.
Click to expand across the usable display. Other panels in this
session hide until you return with Back or Escape, close the expanded panel,
or it expires. Preview positions, sizes and state survive the transition. Drag a
preview to reposition it on macOS, X11 or Windows. Hosts without panel
positioning fall back to the requested size. Wayland may restrict moving
and resizing. By default the panel opens directly to its detail view at
the requested size and can be dragged by its title.
Optional `state` supplies temporary bindings. Interactions run locally with
external tools disabled and no workspace saves. Reusing a name replaces the
panel and resets local changes. Escape at the root, ×, session shutdown or
expiry closes it (default 300 seconds, range 1–3600). `list_overlays` and
`close_overlay` return the remaining names. These tools are unavailable in
`--read-only` and Genesis `--agent` sessions.

## Trust and permissions

Grant access only to an agent you trust with this workspace. The server
can read source, live drafts and data displayed by apps. An agent allowed
to edit code can change what runs under that app's existing grants. Keep
sensitive services restricted to trusted apps. Control approvals in the
MCP client, including approval for deletion.

Add `--read-only` to hide and reject workspace writes. Read tools still
expose workspace data. Schema discovery can start a configured local
server or contact a remote server and refresh its authentication. The
authoring API supplies no raw SQL, arbitrary filesystem access, credential
export, connection management or direct external tool invocation. Manage
credentials and grants in the desktop MCP panel.
