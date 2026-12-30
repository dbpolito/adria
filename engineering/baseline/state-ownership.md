# Who owns `State`?

This is a baseline source map for [roadmap §§4 and 10](../../ROADMAP.md), covering the
top-level fields of [`State`](../../app/main.blood). File stems below refer
to `app/*.blood`; `on` and `main` are in `main.blood`. Rows group fields by
the code that changes them. The readers column highlights dependencies to
preserve when narrowing function inputs. Ownership is inferred from current
call sites; Blood does not enforce these boundaries.

Since this baseline, `State.appearance` owns the nine window fields listed
under `titlebar_left` below. Each window or preview owns its image handles,
theme selection and platform capabilities. They remain outside saved boards.
`State.schedule` groups refresh deadlines and background opt-ins that travel
with a staged render. Pause settings and job history stay on the host.
`State.execution` owns the current worker exchange, result field, fixture
input and tool flags. New runs start with confirmation off; staged mounts
inherit only the wait flag.
`State.ai` now owns the ACP session ID, prompt text, generation target and
cancellation flag. Genesis and scripts still share `busy`, `stage` and `request`.
`State.editing` holds unpublished page changes. `State.navigation` owns
linked-page history and the app finder. `State.persistence` holds paths,
source file metadata, the saved board, manifest and revision. `State.data`
groups bound tables, the read plan and pending writes. A staged execution
copies the first two and starts with an empty write queue. `State.mcp`
owns the integration profile and catalog; staged renders receive only the
profile and app access rules. `State.jobs` holds the pause flag, status and
bounded history independently of `State.schedule`.

**Lifetime rule:** assume memory local to one `State` unless a row or transfer
below says otherwise. `main` creates a desktop or service instance; a connected
desktop has its own copy. A browser surface owns `Preview.app` between
`browser_open` and `browser_close` (`web/surface.txt`). Mounts, actions and
probes also construct short-lived instances. A service instance serves multiple
peers. `connected` is true on both sides (`service.serve_workspace`,
`client.remote_board`), so it cannot identify the owner of a write.

## Workspace, storage and host

| Fields | Principal writers | Readers, lifetime and persistence |
| --- | --- | --- |
| `board` | `storage.read_workspace`, `feed.apply_feed`, `updates.install`, `on`, `components.component_action`, `space.drag`, `groups.group_action`, `views.arrange_selection` | Active working copy for dashboard, Kit, scripts, inspector, author, jobs and storage. Includes durable data, derived trees and local interaction; see below. |
| `save_path`, `executable`, `examples_available` | `main`, `storage.open_workspace`, temporary instance constructors | Host paths and startup probe for storage, SQLite, agent, workers, examples and dashboard. `--showcase` owns a temporary workspace removed on exit. |
| `saved`, `manifest`, `revision` | `storage.open_workspace`, `read_workspace`, `persist_workspace`, `refresh_author`, `service.commit_action`, `client.remote_board` / `remote_result` | Save, reload, agent, history, author and client compare against these. Full board JSON baseline and original manifest text are caches. SQLite owns the durable revision; clients mirror it. |
| `pending_db` | `scripts.finish_script` appends, `feed.mount_with_tools` replaces, `storage.persist_workspace` clears on success | `database.database_request`, table viewer, save and clean-workspace checks. Uncommitted operations survive across calls; their effects persist in SQLite. `gallery.compile_demo` also exports operations for the standalone demo. |
| `views`, `view_name`, `view_request`, `view_source` | `history.load_views`, `views.view_action` / `arrange_selection`, `on(.ViewName)` | `space.drag`, `groups.move_group` and `history.process_view` / `duplicate_selected`. Only named camera views and locked IDs in `views` go to `.adria-views.json` under the local workspace root, outside revision sync. Name, operation and duplicate source ID are UI/request state. |
| `backups` | `on(.Backup)`, `history.process_backup` / `backup_request` | Dashboard reads list, selection, diff and status. Checkpoints live in `.adria-history`; manual restore copies to a separate directory. Panel state lasts in memory. |
| `external`, `connected`, `scripts`, `showcase`, `demo_grid`, `preview` | `main`, `feed.configure`, `storage.open_workspace` / `refresh_author`, `pages.load_demo`, `service.serve_workspace`, `client.remote_board`, `web/surface.txt:preview_state` | Mode flags gate shell controls, script dispatch, refresh, fit/layout, preview IDs and notices for the active instance. |
| `alternate`, `alternate_camera`, `toolkit` | `on(.Toolkit)` | Parks the other board and camera; swaps back on toggle. Toolkit gates save, reload and workspace actions. |
| `open_gallery`, `gallery`, `gallery_part` | `main`, `space.focus`, `gallery.load_gallery` / `switch_gallery`, `on(.InspectPart)` | Loop consumes open request; gallery and inspector read sample cache and source tab. Gallery swaps **whole instances** via `other`, forwarding appearance, insets, viewport size, inbox and notice counter. |

### What crosses the storage boundary

[`board.widget_json`](../../app/board.blood#L840) has two projections.
`board_json(board)` includes programs, live bindings, distinct defaults and
serialized roots; it drives comparisons and connected snapshots. Layout mode
feeds `workspace.json`: IDs, titles, geometry, groups, schema, other widget
metadata and source kind. It keeps declarative roots for non-page widgets.
Named page roots are regenerated on mount. Source, defaults and linked modules
live under `apps/<id>/`. `state.sqlite` holds `app_state`, migrations, app
tables and revision. [`database.stored_state`](../../app/database.blood#L26)
removes bound table keys from stored JSON and writes changed rows separately.
An app-defined selection, filter, route or form field follows **binding**
semantics even when it looks like a UI preference.

[`storage.save_workspace`](../../app/storage.blood#L293) skips Toolkit, held
drags and busy work; it compares the board **and** pending writes. Persistence
checks disk baselines, stages file publication in `.adria-pending` when needed,
commits SQLite and finishes publication before advancing in-memory baselines.
`publish_revision` writes `.adria-revision` as a signal. `refresh_author` waits
for a clean board and checks interactions including overlays, drafts and pending
writes before reloading. It can reuse unchanged page trees and associated
plans/schedules. `history.duplicate_selected`, checkpoint creation, turn restore
and `agent.poll_agent` have their own clean-state checks.

## Execution, integrations and notifications

| Fields | Principal writers | Readers, lifetime and persistence |
| --- | --- | --- |
| `busy`, `stage`, `request`, `result_field` | `components.component_action`, `pages.stage_mount`, `on(.Generate)`, `main`, `service.service_post` / `service_action`, script, agent and remote completion | Shared dispatch slot: script name and optional evaluation target, or Genesis prompt. Event guards, worker, agent, client and save loop consult it. Interpret with `busy` and caller; a background job calls `poll_script` directly. |
| `typing`, `retype` | `on(.Change)` and busy-script guard, `scripts.exchange_script` / `poll_script`, `client.remote_board` | Native overlapping edits to the same field/callback coalesce while running. The current value is in `board`; these flags coordinate another render. |
| `draft`, `protect_draft_state` | `pages.stage_mount` / `stage_source` / `stage_state_edit`, `feed.mount_with_tools`, author staging, `scripts.finish_script` / `poll_script` | Proposed board and target for one mount. `scripts.exchange_script` / `script_result` and `database.database_request` distinguish staged and protected input. See cancellation below. |
| `exchange`, `bound_tables`, `read_plan` | `scripts.exchange_script` / `finish_script`, `database.database_request` / `remember_read`, mount, reload and service commit | Worker round trips collect answers, bindings and changes per exchange. Table metadata and read plans are reusable execution caches used by script validation, service action checks and subsequent jobs. |
| `tool_config`, `mcp` | `main`, `mcp.init_mcp` / `mcp_action` / `poll_mcp`, `client.remote_result`, `service.service_post` | Worker setup, grants, agent, MCP panel and service routes. Config reference, scope, report, form and panel state are in memory. Host management stores configuration and credentials separately (`tools.save_tools`, `Vault`); connected clients can request changes and read reports. |
| `tool_worker`, `tool_wait`, `query_fixtures`, `tool_confirmed`, `background_read` | `main`, mount, `author_call`, `service.service_action`, `tools.start_background`, `on(.Confirm)`, script/remote cleanup | `scripts.exchange_script` selects worker behavior and request options; client forwards confirmation. Run-specific inputs, including fixture data and explicit confirmation, never workspace bindings. |
| `tool_due`, `background_apps` | Script replies, `space.focus`, `main`, `tools.poll_background`, MCP refresh, mount/reload, `service.commit_action`, `client.remote_board` | Foreground and background schedulers read per-app deadlines and eligibility. Service snapshots send relative delays; clients reconstruct timers. Rebuilt in memory. |
| `jobs_paused`, `job_status`, `job_log` | `mcp.mcp_action`, `service.service_post`, `client.remote_result`, `tools.poll_background` | Scheduler, MCP panel and jobs endpoint. Pause and status belong to the running host and are visible through the service; the bounded log stays on its instance. |
| `data_notice`, `desktop_alerts`, `next_alert` | Script/job results, service, `client.remote_result`, `mcp.mcp_action`, `main` | Pending data message consumed by host or forwarded to peers. Desktop alert opt-in and ten-second throttle are local to the running client. |
| `inbox`, `notice_id`, `toasts`, `feedback`, `notice`, `source` | `components.remember_notice` / `show_toast`, `on`, script, save, agent, feed and remote results, `updates.install` | Dashboard, notification list, palette and error paths. Local messages, undo actions and source/status labels; `feedback` also signals job failure. Gallery transfers inbox and counter. |

### Transfers between instances

- [`feed.mount_with_tools`](../../app/feed.blood#L76) renders into staging.
  After all pages succeed it moves board, pending writes, deadlines, background
  membership, read plans and bound tables back. `author.author_call`,
  `author_render` and `author_screenshot` use separate state for authoring,
  validation, simulation and capture. Author writes go through explicit
  persistence; a temporary `State` alone provides no isolation from host I/O.
- [`service.service_action`](../../app/service.blood#L54) resolves the target
  by ID on a cloned board, rejects direct bound-table patches and sets job
  `selected`. `service_post` checks revision and stages layout separately.
  `commit_action` persists changed board or pending DB work before copying
  board and baselines back; it also copies execution caches, schedules and
  notice. `snapshot` sends the saved board, revision and delays. `card_dialog`
  goes only with the requesting action response (`service.blood:422`).
- [`tools.start_background` / `poll_background`](../../app/tools.blood#L5)
  run a due, unselected app against a cloned board with private selection and
  exchange. Completion updates scheduling, log, status, diagnostics and notice.
  It does not install the job board, focus, drafts or pending writes. The
  completion check compares selection **indices** while deadlines use IDs;
  stability across concurrent reordering is an assumption to check.

## Navigation, editing and rendering

| Fields | Principal writers | Readers, lifetime and persistence |
| --- | --- | --- |
| `selected`, `history`, `front` | `space.focus` / `drag`, `components.component_action`, `on(.ChooseApp/.Back/.Canvas/.Reset)`, `updates.install` | Current widget index, stack of widget IDs and frontmost index. Dashboard, actions, scripts, inspector, jobs and agent target selection depend on them. Per client; execution copies use their own index. |
| `overlay`, `parents`, `drafts`, `pending_action`, `card_dialog` | `on(.Layer/.Confirm/.Dismiss)`, `advanced.close_layer`, `components.component_action`, `scripts.finish_script`, `space.clear_motion` | Panel renderer, confirmation, reload and dispatch guards. Nested nodes, binding snapshots and pending confirmation are local. Serialized card result is reply data; `kanban.open_card_dialog` enters `.Layer`. |
| `popovers`, `hint`, `hover_action` | `on` picker, menu, hint and hover branches, `popover`, `space.focus`, `scripts.finish_script` | Dashboard and `advanced.show_layer`, input guards, camera and reload. Trigger IDs, search, highlighted item and hover are local interactions. |
| `document`, `edit_page`, `copy_source` | `on`, `components.component_action`, `client.remote_result` | One-shot requests consumed by `advanced.edit_document`, `pages.edit_page` and `main` clipboard handling. Document input rechecks widget index/binding; connected desktop suppresses page editing. |
| `inspect`, `code`, `source_top`, `source_files`, `tool_catalog`, `viewer` | `on` inspector branches, `pages.example_actions` / `load_pages`, `scripts.exchange_script`, `inspector.sync_source_scroll`, `table_view.refresh_table` | Inspector/gallery and table renderer read local visibility, highlighted code, scroll, filenames, catalog and table page. Derived from sources, worker or database; separate from actual page edits. |
| `diagnostics` | `diagnostics.record_event` / `report_script`, `main`, `on(.ShowError/.CopyDiagnostics)` | `diagnostic_report`, dashboard and clipboard use elapsed time, events, report preview and status for this run. |
| `camera`, `snap_grid`, `grouping` | `space.fit` / `camera_event` / `drag`, `on`, `groups.pick_member` / `group_action`, `views.view_action` | Projection, guides, group editor and drag logic. Viewport, snap toggle and group selection are local; resulting geometry/group changes belong to `board`. Explicit view saves copy pan/zoom. |
| `origin`, `dragged`, `resizing`, `resize_hover`, `held`, `wake` | `space.drag` / `clear_motion`, `main` hit testing | Gesture, cursor and liquid effects; save, refresh and remote dispatch consult `held`. Pointer/gesture lifetime. |
| `flight`, `progress`, `phase` | `space.focus` / `advance` / `clear_motion`, `updates.install` | Transition target, interpolation and animation clock for dashboard, optics and camera; flight also gates commands and reload. |
| `titlebar_left`, `header_height`, `quad_frost`, `wallpaper`, `brand`, `brand_lit`, `light`, `bloody`, `accent` | `main` launch/window loop, `optics`, `on(.Appearance/.SetTheme)`, gallery switch and preview setup | Window measurements, capabilities, image handles and appearance feed `atmosphere.workspace_theme` / `apply_theme`, dashboard, gallery and panels. Local to host/window; widget theme is derived. |
| `palette`, `app_query`, `app_cursor`, `reveal_app` | `on` picker/search branches, `components.component_action`, agent, `updates.install`, `dashboard.reveal_command` | Shared shell panel visibility and local finder interaction. `dashboard.matching_apps` / `find_apps` and dispatch guards read these alongside `ai.picker`. |
| `ai`, `session`, `prompt`, `generation_target`, `cancel_agent` | `on`, `reset_chat`, `prompt.draft_input`, `agent.poll_agent` / `agent_event`, `history.undo_turn`, `service.service_post`, `client.remote_result` | Genesis, chat, ACP and service. `session` is the ACP ID. Editing text, cursor, chat selection and disclosure UI are local. Generate captures a widget index and copies trimmed text into `request`. See sharing below. |

### Selection and Back

1. [`space.focus`](../../app/space.blood#L261) sets `selected`, `flight` and
   `front`, clears hover action, popovers and layer stacks, and clears toasts
   on widget change. It can schedule an immediate refresh. Showcase Gallery
   takes an early exit. Focus itself does not push history. Component `open`
   pushes the previous ID on a cross-widget jump (32 max); choosing a different
   app in the finder clears history. `.Open` picks a member during grouping.
2. [`on(.Back)`](../../app/main.blood#L730) runs after busy, MCP and drag
   guards. Picker/group, confirmation, popover, palette and inspector handling
   precede layer cancellation. Then `dashboard.parent_page` dispatches
   `back:<level>` for `detail.trail`, before popping history past missing IDs
   and finally deselecting. `.Canvas` clears inspector, history and selection
   directly. `flight` can outlive selection during the return animation.
   [`ui.pages` / `ui.routes`](../../scripts/recipes.js#L215) derive trails
   and run callbacks; `ui.routes` writes `state[field]`, so route changes can
   be shared even though shell history stays local.
3. [`updates.install`](../../app/updates.blood#L81) resolves selected and
   front IDs against the replacement board, preserves the connected selected
   widget's card offsets, reapplies theme and conditionally fits. It closes
   palette, clears prompt and calls `space.clear_motion` (including inspector,
   panels, confirmations and toasts), then refocuses surviving selection at
   full progress. History survives. `storage.refresh_author` can rebuild the
   inspector afterward. `.Toolkit` and `.Reset` explicitly clear history.
4. Keyboard focus, text selection and scrolling also live outside `State` in
   UI commands, scene and host controls. Desktop [`main`'s scroll map](../../app/main.blood#L1047)
   keys body offsets by Toolkit flag, widget ID and trail depth, clearing at
   64 entries. Same-depth routes can share that key. Widget `card_offsets`
   and `card_drag` are local despite living inside `board`; `widget_json`
   omits them.

### Which edits are private?

- **Layer rollback:** [`.Layer`](../../app/main.blood#L385) requires selection,
  clears popovers, pushes any parent and adds one `drafts` entry per layer.
  Only `confirm_discard` layers clone the selected widget's full bindings;
  others push an empty vector. Selection and history stay put. `Input` and
  `Change` edit live bindings. [`close_layer`](../../app/advanced.blood#L3)
  compares serialized state on cancel. A difference queues confirmation;
  dismissing leaves the layer open. Confirmed [`discard`](../../app/components.blood#L74)
  restores the snapshot, then closes, pops and requests opener focus.
  Ordinary close and clearing stacks on focus/install do not restore bindings.
  **The rollback snapshot is private; edits can autosave while the layer is
  open.** Discard can cause a later write and does not undo SQLite operations.
- **Page staging:** cancelling the native editor returns before staging.
  [`stage_mount`](../../app/pages.blood#L245) gives `draft` its own board and
  target, independent of `selected`. Protected renders reject changes to
  supplied bindings except newly supplied table bindings. Successful
  `finish_script` installs the result; `poll_script` drops a leftover proposal
  on completion, including failure. A script error can leave a live form open.
- **Connected edits:** `client.remote_change` diffs against `saved`;
  `remote_result` advances baselines on plain save acknowledgements without
  replacing newer input. Action/workspace responses install a board.
  [`web/connected.js`](../../web/connected.js#L71) keeps `draft`, `pending`
  and `deferred` per page, debounces binding saves for 350 ms and sends actions
  and changed layouts immediately. Refresh waits for pending work/draft.
  Failure can reload the server snapshot. These buffers provide no guarantee
  that unsent edits survive replacement or reconnect.
- **Genesis:** `ai.draft` tracks local prompt editing; `ai.reading` and
  `ai.highlight` track transcript selection. Connected peers can access the
  running service's transcript, agent/model, permission, status and undo
  information (`service.route`, `client.remote_result`, `web/connected.js`).
  `agent.load_agents` / `save_agent` read `agents.json` and remember the chosen
  name in `selected-agent`. Turn checkpoints and SQLite writer records outlive
  the in-memory `ai.backup`, `writer` and `undo_revision` used by `restore_turn`.

The paired Chromium test in `scripts/service.test.mjs` verifies independent
focus, scrolling and unsubmitted drafts while clients share a new revision.
Conflicting edits and reconnects are outside that test. Sharing rules are unchanged.
A refresh can clear local controls, and app-defined bindings can be shared.
When moving fields, check constructors and copy-back sites as well as event
handlers.
