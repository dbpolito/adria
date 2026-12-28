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

## Ask OpenCode

For the desktop's **Generate** button, install OpenCode V2 on `PATH` and
configure a default model that supports tools in your user settings. No
project MCP configuration is required. Open a workspace, press ⌘K or Ctrl+K,
and try “Add a linked settings page to this app and validate both pages.”
The current selection tells the agent where to start. It can edit the
whole workspace.

Adria launches `opencode run --standalone` in a private temporary directory,
registers this executable with `--mcp --agent`, and allows the agent to use
only the listed Adria tools, excluding `delete_app`. Your OpenCode user
configuration and provider credentials still apply. The prompt and any
data the agent reads can reach your model provider and OpenCode history.
Follow-up requests reuse the session while this window is open.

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
| Learn the API and find working code | `get_guide`, `search_components`, `describe_component`, `list_examples`, `get_example` |

`get_app` returns the entry as `source` and linked files as `files` with
`path` and `content`. Submit a new import and its page in one `update_app`.
Append migrations in the same way. Existing migration contents are immutable.
Removing an import unlinks its file; existing files are protected against
accidental replacement. `duplicate_app` runs the copied migrations on a fresh
app ID. `delete_app` requires `confirm: true`. It removes the tile and live
bindings while retaining files and tables; the old ID remains reserved.

`validate_app` and `render_app` return component trees, not screenshots.
External queries stay deferred. Use the desktop to check interaction,
data loading and visual layout. With `list_connections` and `describe_tool`,
omit `id` to inspect default grants for a future app. Supply a saved ID to
check its effective grants. Tool paths use `server.tool` without a `tools.` prefix.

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
