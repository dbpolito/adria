# State and actions

Open **State** and drag the slider. Its binding updates as you move.

<iframe title="Interactive slider playground" src="../assets/live/preview.html?slider" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

For a PsychoScript callback, use [`notify("Saved")`](scripting.md#psychoscript-custom-components-notifications).
The JSON actions below are for snapshots.


Each widget shares up to 128 named JSON values across its views. Scalar controls
and text bindings accept integers (0–100) or strings (≤1,024 bytes).
Grouped selects support up to 512 choices, with indices from 0 to 511.
Use raw names on controls and `{name}` in display text.
`"show":"flag","equals":1` conditionally displays a node. Integer expressions
include `{sum:a,b}`, `{average:a,b}`, `{mul:a,12}`, `{sub:a,b}`, `{percent:a,b}`
and `{pick:index,First,Second}`. Expressions cannot nest.

Button `onClick` accepts actions such as: `{"set":"name","to":"{draft}"}`,
`{"increment":"used","by":5}`, `{"toggle":"flag"}`, `{"clear":"name"}`,
`{"open":"usage"}`, `{"notify":"Saved {name}"}`, `{"toast":"Done"}` or `{"ask":"Review {name}"}`.
Optional `required:["name","accepted"]` checks nonblank strings and nonzero
numbers. `confirm` asks for confirmation. Scripts are opt-in and run in a
confined interpreter. Native pickers require user input. Apple Maps loads
map data when opened. Sample actions do not modify external systems.

## Updates and bounds

```json
{"update":"usage","state":{"used":80},"preview":{"text":"{used}%","size":"display"}}
```

State merges by name. Each supplied view replaces its entire tree. Omitted
fields survive, including unused state names. `{"add": WIDGET}` and
`{"remove":"usage"}` change membership. Wrap up to 12 operations in
`{"patches":[...]}` for an atomic batch. Full scenes replace the workspace.
Focus follows stable IDs. Scenes have 1–32 widgets, up to 512 nodes per
widget, nesting depth 9 from root depth 0, and a 512 KiB JSON input limit.
Each page can contain up to 128 KiB of UTF-8 source and 128 top-level state fields.


## Event order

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

`input`, `number`, `table`, `slider`, `stepper`, `checkbox`, `toggle`, `switch`, `calendar`, `datePicker`, `dateTimePicker`, `dateRange`, `monthPicker`, `rating`, `radio`, `select`, `segmented`, `kanban`, `reorder` accept one `onChange` action. The slider fires it on release.
`input`, `number` accept one `onSubmit` action (Return).

Use `{"script":"save"}` to invoke a [PsychoScript handler](scripting.md). A script receives the updated state.
