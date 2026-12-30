# Page execution baseline

`scripts/behavior-fixtures.mjs` supplies the same programs, defaults, edits,
expected component trees and callback deltas to the native worker, HTTP service
and WASM worker. The expected trees are literals so changing the SDK cannot
silently update both sides of a test.

| Page | Client edit | Callback | Worker state patch |
| --- | --- | --- | --- |
| `counter` | none | `onClick:increment` | `{"count":1}` |
| `entry` | `{"name":" Ada "}` | `onClick:save` | `{"saved":"Ada"}` |
| `directory` | `{"row":2}` | `onClick:open` | `{"picked":"007/b"}` |

Every mount has an empty state patch. The table's one-based row is distinct
from its opaque ID. Both records retain their nested `custom` fields. A
client binding edit is already in the worker's input, so the worker does
not echo it in the patch.

## Trace: Entry

1. `app/modules.blood` separates JSON defaults from the program. On desktop,
   `app/pages.blood` stages the page for mounting. `script_input` in
   `app/scripts.blood` serializes current bindings and initial state separately.
   The worker runs `renderPage` in `scripts/sdk.js` in PsychoScript. It
   constructs the page, registers closures and serializes the button handler
   as `{"script":"onClick:save"}`. Closures stay inside the evaluation.
2. `script_result` calls `updated` in `app/updates.blood` to validate the
   proposed board. `scene/board.blood` decodes bindings and component data
   (`read_state`, `read_node`, `read_component`, `read_action`). The widget
   holds `Vec<kit.Binding>` and a detail `kit.Node` with three children.
   The input's `text` names `name`; the button carries a `kit.Action` with
   required fields, confirmation and script name. See `kit/model.blood`.
3. `detail` in `app/dashboard.blood` scopes Kit messages via `app/components.blood`.
   `kit/components.blood` lays out the column. `entry_control` in
   `kit/fields.blood` sends `.Input`; `from_kit` forwards it to `on` in
   `app/main.blood`. `kit.edit` in `kit/state.blood` updates the binding.
   Drawing the button does not execute its handler.
4. `.Act` reaches `component_action`. Blank input fails the required check.
   A valid click stages `pending_action`. `.Dismiss` clears it and keeps the
   typed name. `.Confirm` consumes it, clears the confirmation text and
   dispatches the script. The worker reconstructs handlers from the current
   state, invokes the matching closure once and renders again. The new detail
   ends in `{"text":"Ada"}`. `finish_script` installs a validated result.
5. Local `save_workspace` compares the serialized board and pending SQLite
   operations. `persist_workspace` commits the transaction and completes
   pending file publication before `publish_revision` signals other clients.
   A text edit can itself be saved; cancelling a confirmation only cancels
   that action. Explicit discard in a draft panel has separate semantics.

## Where execution differs

| Host | Input and execution | Persistence |
| --- | --- | --- |
| Native local | Kit events enter `on`; `poll_script` drives the executable's worker. Host supplies SQLite answers and handles tool grants. | Workspace files and SQLite, with `.adria-pending` for publication recovery. |
| Connected native / browser | `remote_change` in `app/client.blood` or `changes` in `web/connected.js` computes a binding delta. Browser edits debounce for 350 ms; actions flush immediately. The service checks revision and allowed fields, builds a private job in `service_action` and runs the server's program. | `commit_action` publishes after persistence. A stale request returns 409. An invalid binding returns 422 without advancing the revision. |
| Standalone WASM | `web/surface.txt` routes Kit events through `preview_on` and emits state/action. `web/demo/demo.js` drives the local worker. Documentation previews use `runPage` in `docs/assets/live/programs.js` and a preview database. | Local browser state; no paired service, desktop workspace revision or live integration credentials. |

## Reproduce

After building the native and browser targets, run:

```sh
node --test --test-name-pattern='baseline tree|native fixtures|native callback|baseline form' scripts/service.test.mjs web/live.test.mjs
```

The service test reopens the saved workspace with `--compile-workspace`.
The 470 and 1080 pixel WASM cases exercise real input, required validation,
cancellation and confirmation. Worker-only checks dispatch identifiers
directly; they cannot establish whether a user confirmed a button.
