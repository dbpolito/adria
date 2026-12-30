# Adria Server

One process serves one trusted workspace for a single owner. A paired browser,
native window or API client can read the whole workspace, change records,
configure integrations and use the server's ACP agents. Only share a pairing
link with a device you trust with those permissions.

## Start

Build from the project root with the [desktop dependencies](GUIDE.md#run) plus
Clang with WebAssembly support and a compatible `wasm-ld`. Set `BLOOD_WASM_LD`
if the linker is outside `PATH`.

```sh
make web
./adria --init-workspace Team examples/counter.js examples/crm.js
./adria web --workspace Team
```

`make web` embeds compressed browser assets in `adria`. The resulting executable
needs the normal platform libraries. Node.js is only needed at build time.
Plain `make` on a clean checkout builds the native client and HTTP API without
the browser bundle. Rebuild with `make web` after changing browser sources.

Choose one way to run the server:

| Command | Lifetime |
| --- | --- |
| `./adria web --workspace Team` | Starts the server and opens the default browser. Closing the tab leaves the server running. |
| `./adria serve --workspace Team --port 4096` | Prints a single-use browser link. No window or display required. Use port `0` for an available port. |
| `./adria desktop --workspace Team` | Starts a private server on an available port. Closing the native window stops its server. |

`./adria` and `./adria --workspace Team` keep the standalone desktop workflow.
Use a single server for all connected clients to avoid running schedules twice.
The public demo and docs playground still run in the browser with local data.

## Pair a client

Use the link printed by `serve` within five minutes. The code is in the URL
fragment. The browser removes it and stores the bearer token in session storage.
Reloading the tab keeps the session. Restarting the process invalidates every
token and generates a fresh link. Treat terminal output and service logs as
private. A new code replaces any outstanding code.

Open **Server → Pair** to create another one-time link. Paste it into a browser
or pass it to `./adria --connect 'http://127.0.0.1:4096/#CODE'`. To avoid putting
the link in shell history, read it into a shell variable first. An API client
can also set `ADRIA_TOKEN` and use `./adria --connect http://127.0.0.1:4096`.
The native client accepts HTTP on 127.0.0.1 and HTTPS for remote hosts.

## What runs where

- Clients render the canvas and handle focus, scrolling, drag and text input.
  The server validates changes against the current revision, executes stored
  PsychoScript, and commits the workspace and SQLite changes. A stale write
  returns HTTP 409. Review the latest state before repeating an action;
  external service writes cannot be rolled back by SQLite.
- The browser subscribes to `/api/v1/events` for invalidation and notifications.
  A reconnect receives the current revision. The native window checks
  `/api/v1/status`. Notifications are transient. Closed tabs receive no push.
- Use **Server → MCP** to add a remote server, connect, sign in or change scope.
  Configure local commands and REST profiles on the host, for example
  `./adria --tools /absolute/path/tools.json serve --workspace Team`.
  See [connected pages](APPLICATIONS.md#connected-pages-desktop). Local MCP
  processes, HTTP calls and credentials stay on the host. OAuth opens a browser
  on the host and uses its loopback callback. Complete sign-in there before
  running unattended. A client cannot install a local command through the API.
- **Server → Jobs** pauses or resumes scheduled background reads. Schedules
  are discovered on mount. The running server owns the timers and query cache.
  A restart rebuilds timers; missed runs are not replayed. To allow saved
  reads across restarts, set `ADRIA_QUERY_CACHE=1` on the server and use
  `cacheFor` on eligible queries. Results are unencrypted in the server
  user's `~/.adria/query-cache.sqlite`. See [cache settings](APPLICATIONS.md#keeping-successful-reads-across-restarts).
- **Server → Genesis** uses agents installed on the server. Clients share one
  conversation, permission prompts and cancellation. The server keeps its
  conversation in memory. Configure commands in the server user's
  `~/.adria/agents.json` as described in [MCP.md](MCP.md). Choose the agent
  and access mode before starting a conversation. Model options appear after
  the agent advertises them.
- Edit source files and manage attachments, migrations, templates and backups
  on the server. The connected UI does not provide all standalone desktop
  editors. Use the [backup and restore commands](GUIDE.md#checkpoints-and-portable-workspaces)
  and a separate destination for recovery.

## HTTP API

See [OpenAPI 3.1](api/openapi.json) and the [TypeScript client](api/client.ts).
Regenerate both with `node scripts/server-api.mjs`.

```ts
import { adria } from './api/client.ts'

const origin = 'http://127.0.0.1:4096'
const {token} = await adria(origin, code).redeem({})
const client = adria(origin, token)
const {revision, connected} = await client.workspace()
console.log(connected.widgets)
```

Use a fresh code for `redeem`. All requests use `Authorization: Bearer …`.
Send JSON with a content length, up to 512 KiB. For actions send the widget
ID, revision, callback name from the rendered tree and only changed bindings.
Use `POST /api/v1/layout` for a group edit or move. Include `revision` and a
`widgets` array of `{id, group, position, dimensions}` patches. All members
commit together. Supply absolute positions for every moved widget.
Leave database-bound table values out of `state`. Set `confirmed` only after
the user approves a write. Clients must never retry writes automatically.
For SDK `onClick` callbacks found in the saved component tree, the server
checks required bindings against the submitted values before checking
confirmation. A missing value or confirmation returns HTTP 422 without
running the callback or saving the submitted values. Clients still own the
confirmation prompt, including controls inside transient dialogs.
`POST /api/v1/session/prepare` takes `{"revision": N}` and starts the selected
ACP agent if needed, without sending a prompt or clearing the conversation.
Read `GET /api/v1/session` until `preparing` is false. `models` lists the
advertised choices; `setupError` describes a failed setup. A prompt can also
join an in-progress setup.

HTTP 202 indicates an asynchronous operation: read `session` or `connections`
for the outcome. `events()` returns the raw streaming response.

## Self-hosting

The server binds only to IPv4 loopback. For a private connection use
`ssh -L 4096:127.0.0.1:4096 host` and open the printed loopback link.
For an HTTPS reverse proxy set `ADRIA_PUBLIC_ORIGIN=https://adria.example.com`
on the server, without a trailing slash. Use a dedicated origin behind your
access controls. Forward the original `Host`, pass `Authorization`, disable
response buffering and caching, and proxy the entire origin. Example for Caddy:

```caddy
adria.example.com {
    reverse_proxy 127.0.0.1:4096 {
        flush_interval -1
    }
}
```

No public listener, built-in TLS termination, cross-origin access or multi-user
isolation is provided. All clients share an owner token. Restart the server to
revoke it.

### Linux user service

Install the executable at `~/.local/bin/adria` with its shared libraries
available. Copy [adria.service](deploy/adria.service) into the user systemd
unit directory, adjust the workspace path and run `systemctl --user daemon-reload`
and `systemctl --user enable --now adria`. Read the pairing URL with
`journalctl --user -u adria -n 10`. Ensure the service environment includes
the commands used by your integrations.

### Docker on Linux

Build `make web` on Linux first. The image packages that executable and its
graphics libraries. Host networking keeps the listener on host loopback.

```sh
docker build -f deploy/Dockerfile -t adria:local .
docker run --rm --network host -v adria-data:/data adria:local
```

The image runs as UID 1000. The volume holds `/data/workspace` and
`/data/.adria`, including credentials. Protect both. Install agent or local MCP
executables in your own derived image if needed.
