# Execution hosts and action lifecycle

## Execution boundary after extraction

`worker_policy` selects a worker from the target program, integration
grants and execution options. A fixture or result field always selects the
local worker. Native hosts use a three-second deadline for local runs and
60 seconds for integration runs, with a 512 KiB reply limit. The VM's
own evaluation limits remain in `scripts/worker.blood.in`.

`app/execution.blood` validates a reply against the live board, optional
draft, bound tables, worker exchange and `ResultPolicy`. The host chooses
the target, response size limit and whether notifications or dialogs are
allowed. No window, database handle or integration credentials enter this
step. `ExecutionResult` distinguishes rejected replies (public feedback
and a separate diagnostic), background notices, and accepted updates.
Only an accepted update can carry a proposed board, new table bindings,
pending SQL operations or a dialog. `changed_bindings` computes the sparse
patch for one app on demand using the same wire comparison as the connected
desktop. The host installs the proposal and commits separately.

`complete_background` resolves a finished job by app ID on the current
board. Results for removed apps are ignored. Reordering cannot redirect a
refresh to the app now occupying an old index.

This is a source trace of current behavior for [roadmap §§5, 6 and 8](../../ROADMAP.md).
The key distinction is **which `State` receives the result**. `finish_script`
can install a board and append pending database operations without saving
anything. Conversely, a tool may already have changed an external system by
the time the host rejects a result.

## Host capabilities

| Host | Database | Integrations | Scheduling | Notifications | Attachments | Clipboard | Navigation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Local desktop | Workspace SQLite; memory at revision zero | Native tools worker, app grants | Selected page and opted-in background queries | Feedback, toasts, optional OS alerts | Native chooser | Window clipboard | Local focus, layers and history |
| Workspace service | Owns workspace SQLite | Server-side tools worker and credentials | Background loop; returns foreground refresh delays | Status and event stream; dialog in action response | No chooser or action upload | None | Returns scene; clients own focus |
| Connected desktop | Sends changes to service | Service | Polls status and mounts due selection | Client toast and optional OS alert | Native chooser | Window clipboard | Local |
| Connected Canvas/WASM | Sends changes to service | Service | Client timer and service events | Client notice/toast and dialog | Browser chooser | Browser copy | Local |
| Standalone WASM workspace | In-memory SQLite, pending operations in surface | None | No tools scheduler | Local transient UI | Browser chooser | Browser copy | Local workspace |
| Single-page web preview | In-memory SQLite with operation log | None | None | Preview notification and dialog | Browser chooser | Browser copy | One editable widget |
| Author MCP | Workspace reads, speculative SQL; only write tools save | Depends on operation and fixtures below | No persistent job loop | Returned data where supported | No interactive chooser | None | Temporary view for inspection/capture |

On desktop, `app/components.blood:component_action` handles `open`, `copy`,
`notify` and `toast`. `app/main.blood` drains `copy_source`, runs
`app/advanced.blood:edit_document` via `Trackpad.document`, and gates OS
alerts on `desktop_alerts` with a ten-second interval. The platform bridges
are `app/linux.c`, `app/pinch.m` and `app/windows.c`. An attachment selection
updates a binding with a name; it gives page code no file handle. Browser
hosts call `chooseAttachment` and `navigator.clipboard.writeText` with a
manual copy fallback. `web/surface.txt` consumes the returned name only for
the pending target while selected and idle. These are host UI operations,
separate from MCP/REST grants.

`web/connected.js` posts changes. `web/demo/demo.js` instead sends the
surface's `request` to `docs/assets/live/evaluate.js` (ten-second watchdog).
The `=` reply path in `web/surface.txt` calls `database_request` under
`Fs.Empty` or `finish_script`. The single-page path uses
`docs/assets/live/preview.js` → `evaluate.js` → `programs.js:runPage` and
`previewDatabase` → `web/surface.txt:preview_query` / `preview_sql`. It
accepts one patch targeting that widget and advances the temporary log
before the returned scene is loaded. It bypasses native `action_result` and
workspace publication. Neither standalone path saves a workspace revision.

## What each native run owns

`State` in `app/main.blood` combines execution, persistence and window state.
The constructors below leave unspecified fields at their defaults. A cloned
board alone does not isolate a run from disk, a worker cache or a network.

| Entry point | Inputs and working state | What escapes |
| --- | --- | --- |
| Desktop action | Live board, selection, bindings, request, optional result field and confirmation, existing pending SQL, workspace and tools state | Installs directly into live state; save is a later step |
| Desktop edit / initial mount | `app/pages.blood:stage_mount` stores `(board, index)` in `draft`, sets `mount` and clears result field and feedback. `stage_source` and `stage_state_edit` enable state protection. | Accepted draft replaces the board; `poll_script` drops an unfinished draft on failure |
| Workspace load | `app/feed.blood:mount_with_tools` stages a board with workspace, worker, binding and scheduling context; mounts non-reused pages with protected state | Transfers board, pending SQL, timers, background membership, read plan and bound tables after the loop. `app/storage.blood:refresh_author` also rejects a reload with pending SQL. |
| Service action | `app/service.blood:service_action` clones the board, selects the requested ID, copies revision, manifest, saved snapshot, path, executable, MCP/config, table bindings, read plan and scheduling maps. Sets `connected`, waits for `mount`, takes request fields from the client. No live drafts or pending SQL. | `commit_action` installs persisted changes and copies binding, read, schedule and notice metadata. Layout uses a smaller job with no script. |
| Background | `app/tools.blood:start_background` clones the board, selects the oldest eligible due page other than the current selection, sets `background_read`, `mount` and tools mode. Copies executable, MCP/config, path, revision, tables and read plan. No live pending SQL, draft, confirmation or saved snapshot. | Worker cache, job log, due time or membership removal, status, diagnostics and notice. No board, focus, bindings or SQL merged. |
| Author request | `app/author.blood:author_call` starts empty with scripts, host root and executable, then `read_workspace` loads the saved revision. `author_mount` can reuse query shapes for the same app and revision. | Temporary results and cached read plan; only the write branch calls `persist_workspace`. Separate screenshot state has its own camera. `get_errors` builds a fresh protected probe per named page. |

`start_background` requires jobs enabled, background membership, a due time,
a named page and enabled tools. Desktop and `serve_workspace` poll an active
job before a foreground script. `tools/runtime.js:render` requires an
unconfirmed background mount without catalog or wait, and queues only
opted-in queries. `validate_reply` returns no board for background work; it
can extract a notice without validating the patch tree. `complete_background`
keeps 12 log entries, marks a now-selected app due immediately, otherwise
backs off a failed job for a minute, copies its next due time or removes
membership. Completion resolves the current index by ID. It does not
recheck the revision or current grants before forwarding metadata.
The snapshot protects edits; it does not prove that a late notice is current.

## From input to dispatch

1. **Desktop.** Kit events reach `app/main.blood:on` and
   `component_action`. The latter checks selection, busy and modal state,
   then required bindings (trimmed text or nonzero value). A confirmation
   stores `pending_action`. Dismiss/Escape clears it; `.Confirm` takes it,
   clears the prompt, dispatches again and sets `tool_confirmed` for a
   started script. Ordinary binding actions use `kit.apply`; sequences
   dispatch each step. `script` and `evaluate` require scripts enabled and
   a board within `MAX_JSON`; `evaluate` supplies a result field.
2. **Connected clients.** `app/client.blood` and
   `web/surface.txt` → `web/connected.js:changes` compare bindings with the
   last snapshot. They send changed values, target, revision and, for an
   action, the action string, result field and confirmation. Browser edits
   debounce for 350 ms; actions and layout changes dispatch immediately.
3. **Service.** `route` checks host, supplied origin, framing and bearer
   token for the action API. `service_post` requires one document, rejects
   busy or stale requests (409, including a newer `.adria-revision`), and
   queues one job. `service_action` allowlists fields, resolves the ID,
   rejects direct changes to known bound tables and calls `updated` for
   state/position/dimensions. A nonempty action needs a program and at most
   4,096 bytes. An empty action can commit the patch without a render.
   `/layout` checks distinct IDs and calls `author_layout`.
4. **Trust boundary.** The service uses server-held program text. It applies
   the same `kit.action_gate` as desktop to matching SDK buttons in the
   compiled roots. It accepts the authenticated client's `confirmed` boolean
   and cannot verify a displayed prompt or inspect a transient dialog.
   SDK handler lookup below checks callback existence. It cannot establish
   user consent. `/session/cancel` targets the agent; it does not cancel
   `server.action`. `service_io` leaves a waiting peer alone while the job
   runs, so disconnecting cannot be relied on to prevent a commit.

## Worker, permissions and limits

`app/scripts.blood:poll_script` → `exchange_script` → `script_input` sends
newline-delimited JSON to `--worker`. A draft forces `mount`; otherwise the
selected widget supplies the target. The envelope contains ID, action,
result field, prior database answers, target program/state/defaults, sibling
IDs and state, and legacy roots where needed. It strips **known** sibling
bound tables. Other sibling state remains visible. Flags include confirmation,
background, catalog, wait, live, deferred initial render, fixtures and a
workspace cache scope. `connected` on `State` controls `live`; tools worker
selection separately requires a named page, no fixtures or result field and
`tools_enabled` (active app or wildcard with exclusions, config fallback).

- `scripts/worker.blood.in` runs ordinary PsychoScript with `ps.NoHost`.
  `scripts/sdk.js:renderPage` renders to register handlers, checks the event
  and numeric index syntax, invokes the registered callback for non-mount
  events and renders again. Results can include shared patches, a notice or
  a click dialog. Rendering still runs page code. The protected draft
  comparison described below applies only when explicitly enabled.
- `app/tools.blood:tools_loop` brokers the tools runtime. `tools/config.js:grants`
  combines app overrides (including `off`) with permitted server scopes.
  `tools/runtime.js:runPage` checks the granted path and write permission,
  resolves the tool and validates arguments against its schema before
  `tools/transport.js:callTool`. Credentials and transport stay on the host.
  `resolveTool` requires GET/default for REST reads; MCP reads accept absent
  annotations or a read-only hint. The host depends on accurate classification.
- Writes require confirmation **and** `onClick:`, `onSubmit:`, `onCardMove:`
  or `onMove:`. Mount has no direct dispatch; `runLoader` has `write:false`.
  Tool failures can reach page code as errors it can catch. Query tickets
  are canceled on replacement or refresh; `collect` ignores obsolete tickets.
  Intervals are 10–86,400 seconds or five-field UTC cron. Loading normally
  requests another mount after 150 ms. Optional `ADRIA_QUERY_CACHE=1`
  enables scoped disk caching for eligible connections.
- `scene/board.blood` and the ordinary worker cap page source at 128 KiB,
  canvas/update at 512 KiB and worker input at 576 KiB. Page VM limits
  include 350 ms (700 ms for rerender), 32 MiB heap, 100,000 array entries
  and depth 64. The tools controller has separate limits. Native exchange
  deadlines are 3 seconds locally and 60 seconds with tools, across SQL
  replays. Timeout, broken pipe or oversized reply aborts the child.
  `runPage` allows 24 tool slots; tool results and query data are limited
  to 256 KiB each, with eight queries per page and eight queued/running
  jobs per runtime. `tool_http` sets 15-second header and 20-second total
  timeouts.

## Speculative SQL and result validation

1. An `@` reply enters `app/database.blood:database_request` (32 answers,
   64 KiB per request). The host opens `state.sqlite` or an in-memory
   database, starts a transaction, checks the saved revision, replays
   `pending_db` and this exchange's changes, then runs `db_query`. It
   validates structured operations, schema and ownership; related tables
   require sharing and are read-only. Mount/draft changes are limited to
   migrations and `sync` matching existing host rows. The host rolls back,
   remembers changed operations and answers, and reruns the worker. Read
   plans cache query shapes for subsequent catalog requests.
2. `exchange_script` drains and discards superseded typing replies. It
   decodes scheduling/notice prefixes and calls `finish_script`. A `!`
   reply sets feedback. Otherwise `action_result` checks transient fields
   (including nonempty notices up to 720 bytes) and validates eligible
   click dialogs against the resulting board. `script_result` uses
   `app/updates.blood:updated` to decode the board or apply edits to a copy
   (1–12 patches per batch), checking component properties, bindings and
   size. The ordinary path guards sibling bound tables. Protected drafts
   compare serialized state for each original widget, allowing newly bound
   target tables.
3. On an accepted board, `finish_script` records table bindings, moves
   exchange changes into `pending_db`, calls `install` and applies transient
   UI. `install` also touches selection, theme, camera and interaction state.
   A failed result does not install that batch. Earlier input edits, query
   activity and external calls are outside this rollback boundary.

## Author validation and simulation stop points

`author_dispatch` filters write tools for read-only hosts and destructive
tools for agent hosts, then checks allowed and required fields.
`author_call` checks the supplied revision for writes. `author_render`
can prime a linked migration catalog through `database_request`, polls a
private worker synchronously, aborts it on exit and surfaces feedback.

- `validate_app` goes through `author_program` → `stage_source` → protected
  mount → `author_render`. `render_app` mounts a saved page with optional
  temporary state. Both can initialize MCP without fixtures. Initial draft
  mounts defer loaders and discovery; this is not a test of live query
  success. `preview_changes` skips MCP initialization, stages the proposal,
  applies proposed layout and returns `preview_diff`. Inspection, audit,
  measurement, errors and screenshots also use temporary views without a
  live tools loop.
- `simulate_action` and `test_workflow` skip MCP initialization. Fixtures
  supply query data/errors; fixture tool functions throw on invocation
  (`scripts/sdk.js`). `app/audit.blood:simulate_script` checks event family,
  argument count and a serialized script key in the rendered widget, then
  selects the widget and runs `author_render`. Supported events are click,
  change, submit, card click, item click, column move, move and card move.
  Indices are zero-based. This bypasses Kit hit testing, required fields,
  disabled controls and the confirmation interaction.
- A workflow carries temporary state and pending SQL through 1–16 steps,
  remounts named pages after nonempty state patches and checks optional
  `expectText` against detail JSON. It returns the final widget. A single
  simulation can also return notification and dialog data. **Stop here:**
  no live tool dispatch, desktop installation, OS notification, persistent
  scheduler, `persist_workspace` or revision signal for a simulation.
  Validation does not exercise every callback, save conflict, file
  publication or recovery path.
- **Isolation caveat:** `read_workspace` calls `recover_workspace` even for
  reads. It can finish or discard an earlier save intent. SQL probes use
  the real database at positive revisions, with rollback. A temporary
  `State` and a non-write MCP specification do not guarantee zero filesystem
  activity.

## Commit, publication and retry

**Desktop:** the main loop calls `app/storage.blood:save_workspace` on input,
change or exit for a saved workspace. It skips toolkit, held, busy and
unchanged states without pending work. A save failure leaves installed edits
and pending operations visible for a later save attempt, reports feedback
and suppresses the queued data notice. Retrying persistence does not rerun
the callback.

**Service:** `serve_workspace` polls the private job, then `commit_action`
rejects feedback, persists a changed snapshot or pending SQL, signals the
revision and replaces the live saved state. It copies metadata even for a
successful no-op. The waiting peer gets a snapshot and optional dialog
(200), validation failure (422) or commit error (500). The event serial
advances on revision changes **or** notices; it is not a database revision.
Author write tools pass `host.writer` into persistence and report `saved`
and `notified` separately.

**Storage:** `persist_workspace` checks snapshot, paths and relevant on-disk
files, takes `BEGIN IMMEDIATE`, checks the database revision and outstanding
intent, advances the revision inside the transaction, replays pending SQL
and stores app state. For file changes it writes `.adria-pending` before
`COMMIT`, then calls `finish_publication` under a second writer lock.
Only after success does it clear pending SQL and advance in-memory state.
`publish_revision` writes `.adria-revision` best effort. A failed signal
does not undo a save. A failure **after SQLite commit** can leave durable
changes ahead of memory and files. On reopen, recovery uses the committed
revision to discard an uncommitted intent or finish publication.

**Unknown outcomes:** `web/connected.js:commit` clears deferred work on
error and reads `/workspace` (falling back to its current snapshot).
`app/client.blood:remote_step` schedules a fresh fetch. Neither deliberately
reposts a lost action. Within one tools dispatch, SQL replay reuses recorded
answers by slot and arguments; a changed call order fails. `callTool` retries
an expired MCP session only for an explicitly read-only hinted read, after
resolving and validating again. HTTP 429 establishes a cooldown. These
mechanisms provide no durable action deduplication or transaction spanning
an external write and SQLite. After timeout, stale revision, failed local
commit or lost response, reconcile the workspace **and** the external
outcome before considering another write.
