# Diagnostic paths

Source trace for [P0 §3](../../ROADMAP.md#3-standardize-diagnostics).
Both examples reach `State.feedback` in `app/scripts.blood`, but at different
points. The binding fails while decoding a successful render. The callback
fails before there is a result to decode. The state receiving the failure
determines who sees it (see [execution hosts](execution-hosts.md)).

## Missing input binding

1. Return `ui.input("missing")` from a page with no `missing` in defaults
   or live state. `validate_app` in `app/author.blood:author_call` builds the
   proposal with `author_program`, stages a protected draft with `stage_source`
   and runs `author_render` on temporary state. Validation executes a mount.
2. `scripts/sdk.js:renderPage` returns the tree. `poll_script` drives
   `exchange_script` → `finish_script` → `action_result` → `script_result`.
   `app/updates.blood:updated` checks the proposed change. In
   `scene/board.blood:read_component`, `kit.binding` misses and raises
   `kit.InvalidBoard` with `ui.input needs a string binding. Initialize the named field in defaults.`
   A numeric field instead yields the same first sentence followed by
   `Check the live state and defaults.`
3. `read_node` preserves a nonempty message. For an empty component error it
   supplies a component kind and depth; malformed JSON fields have a separate
   fallback. Depth alone cannot identify a child among siblings. `finish_script`
   calls `reject_script` with the original feedback and a safe diagnostic,
   then returns before installing the patch.
   A live action that first reveals this input on rerender takes the same path.

## Throwing callback

1. Give a valid button key `save` and an `onClick` handler that throws
   `Error("save failed")`. Mount registers the handler and exposes
   `onClick:save`. Neither `validate_app` nor a clean `get_errors` mount
   establishes that clicking succeeds.
2. For a saved page, `simulate_action` applies optional state and mounts.
   `app/audit.blood:simulate_script` checks the event family, argument count
   and serialized script name, then sets selection, request and busy state
   and calls `author_render`. A missing key fails here before invocation.
   Simulation skips live integrations and Kit interaction checks. A desktop
   click reaches the worker through `app/components.blood:component_action`
   after applicable required-field and confirmation checks.
3. `renderPage` renders again to register handlers, checks the action and
   invokes it. An uncaught synchronous throw skips `rerender`. The ordinary
   worker (`scripts/worker.blood.in`) sends `!` plus the VM error message.
   `finish_script` strips `!`, trims the text and sets `Script: <message>`.
   That prefix also covers other script failures, including initial render.
   Neither failure installs the proposed batch or promotes its SQL changes.
   Prior edits and any external writes already issued can survive failure.

## Public results and Genesis

| Boundary | Current behavior |
| --- | --- |
| Author MCP | `author_render` raises `kit.InvalidBoard` from feedback. `author_dispatch` returns `mcp.Tool.Result.error` (`isError: true`, text in `content[0].text`). `get_errors` instead catches individual protected mount failures and returns a successful `{revision, errors: [{id, message}]}` result. It does not replay earlier actions. |
| Connected action | `app/service.blood:commit_action` rejects private job feedback before persistence. The peer receives HTTP 422 with `{"error":"…"}`. The job's chat and diagnostic events are local to that state. |
| Desktop Genesis | `reject_script` and early worker launch, transport and database failures call `app/diagnostics.blood:report_failure`. With existing chat history, a foreground failure adds `App error` with `app: message recovery` unless identical to the last line. Background errors skip chat. `poll_script` uses the safe text for a failed draft notice. |
| Agent-driven Genesis | An author probe has its own state. On a failed ACP tool update, `app/agent.blood` matches the tool call ID and sets `Tool failed` with the agent/tool label and safe reason. `tool_diagnostic` selects the first nonempty text block or `rawOutput.error` / `error.message`. `agent_diagnostic` classifies it before storing any failure text. A successful tool containing an errors array does not itself trigger this branch. |

## Internal diagnostics

`Diagnostics.latest` holds the most recent structured failure for that
`State`. A successful run leaves this history intact. Use `feedback` to
determine whether the current run failed. No diagnostic fields are added
to saved boards, worker replies, MCP results or HTTP bodies.

| Origin | Code / category | Context |
| --- | --- | --- |
| `read_component` binding templates | `binding.missing` or `binding.type` / validation | Known component, expected type in message, distinct recovery guidance |
| `read_node` generic component template | `component.invalid` / validation | Kit component and depth 0–9, only after matching the entire template |
| `!` reply | `script.failed` / execution | Host app and phase; no thrown text enters the diagnostic |
| Worker or database failure | `worker.launch`, `worker.timeout`, `worker.oversized`, `transport.disconnected`, `database.failed` | Selected at the failure site before the exchange is cleared |
| ACP failure | Recognized safe template or coarse category, `error.unknown` otherwise | Agent phase; catalog tool name or generic `tool` in events |

The native host attaches app ID and phase (`mount`, `action`, `background`).
`classify_diagnostic` adapts string-only errors. It reconstructs binding
and component messages from bounded choices. Other keyword matches select
fixed labels and can misclassify errors. The worker supplies no reliable
indication of whether execution reached the handler. Reserve `callback.failed`
for an explicit worker signal. `read_node` carries the view, known property
names and zero-based indices into `InvalidBoard.path`. Genesis can identify
`detail.column[1].row[0]` without including a user-defined key or binding.
Failures before component decoding can lack a path. The worker supplies no
mapped VM locations, so source line and column remain unset.

## Privacy boundaries

`record_event` keeps 100 process-local events with elapsed time and revision.
The v1 report includes workspace app identifiers, built-in agent name or
`custom`, and model selection status. Treat app IDs as visible metadata.
The host records safe summaries before constructing either the reviewed
report snapshot or individual Genesis error copy. Agent-provided tool titles
are checked against the embedded author catalog in native-only `agent.blood`.
Shared diagnostics work in the staged WASM renderer without that catalog.

Raw `feedback` remains available to local callers and can reach author MCP
and HTTP error text. A thrown query value or a tool error passed to page code
by `tools/runtime.js` can contain private data. The report and Genesis error
filters do not sanitize those public responses, normal assistant conversation,
permission details or successful tool subjects. Authenticated `/api/v1/session`
includes conversation data. Do not treat a session dump as a shareable report.

## Regression checks

`app/diagnostics_tests.blood` exercises missing and mistyped bindings,
worker failures, both clipboard paths, duplicate and background suppression,
spoofed validator text, ACP content and fallback errors, and a real throwing
callback via `simulate_script` when the native worker exists. The simulation
test seeds chat to exercise the shared hook; ordinary author calls use a fresh
state. `app/author_tests.blood` covers event bounds, reviewed snapshots and
tool correlation. Run `make test` with a current worker. For a future change
to public error text, also exercise MCP `isError`, `get_errors`, HTTP 422
and unchanged revision with synthetic fixtures.
