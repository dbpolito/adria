# Kit for Blood UI

Kit provides fluent constructors for the 113 components Adria renders on desktop and in WebAssembly. The renderer depends on `ui`, `motion` and the local `kitmodel` package. The library has no application entry point and runs without Node, PsychoScript or OpenCode.

Both packages contribute to `namespace kit`. Declare `kitmodel` directly
when using `kit.Node`, fluent constructors, `kit.Binding`, `kit.Action`,
`kit.apply` or `kit.edit`. `kit.initial_bindings(root, initial)` infers
control defaults without a window. Run `node scripts/check-kitmodel.mjs`
with `wasm-ld` on PATH or `BLOOD_WASM_LD` set to test native and WASM.

`kit.accept_input(mut state, input)` accepts `.Press(action)`,
`.Input(key, value)` or `.Change(key, value, after)`. `.Edited` means a
text edit succeeded. `.Rejected` leaves state intact. `.Dispatch(action)`
asks the host to check `kit.action_gate` and authorize the action. A change
updates its binding before dispatch. The model never runs a callback.
See `app/components.blood` for the desktop and WASM adapter.

## Try the counter

With Blood 0.0.28, run `make counter` then `./counter` on macOS or Linux (see [Linux build settings](../README.md#linux)). On Windows, run `node scripts/build-worker.mjs`, `blood pkg fetch` and `blood run counter.main`. The [counter](../examples/counter/main.blood) is a separate workspace member. Its [manifest](../examples/counter/package.blood) shows the dependencies for a desktop window.

```blood
let w = kit.mount(kit.column([
    kit.text("Count: {count}").size("title"),
    kit.button("Add one").primary().key("add").on_click(kit.increment("count")),
    kit.button("Reset",kit.set_number("count",0)).variant("ghost").key("reset")
]).gap(8.0))
```

Mount once. Keep the returned `kit.Widget` in application state and call `w.view(width,mut v)` from `draw`. The view reads `w.state` on every frame. `mount` infers fields from controls and actions. Pass explicit starting values and a theme as the second and third arguments:

```blood
let w = kit.mount(kit.card([
    kit.input("name").label("Name").hint("Your name"),
    kit.text("Hello {name}"),
    kit.checkbox("alerts","Send updates")
]).pad(16.0),[kit.text_binding("name","Sam"),kit.number_binding("alerts",1)],kit.appearance(true,"mint"))
```

## Empty collections and form feedback

For an empty collection, `kit.empty_state("No projects", "Create your first project.", [kit.button("Create",kit.flip("creating")).primary()])`
returns a card. Omit the third argument for a message without actions.

Use `kit.number_input("seats").label("Team size").suffix("seats").description("Includes 10 seats.")`
for a numeric field with a unit. `.error("Choose 10 or fewer.")` replaces the
description until cleared with `.error("")`. Validate the value in your handler.
Buttons accept `.variant("filled")` for soft emphasis and `.variant("danger")`
for destructive actions. Use `.confirm("Remove this item?")` to request confirmation.

See [UI kit research](REFERENCES.md) for the design references and follow-up ideas.

`kit.button("Add").icon("plus").size("md")` and
`kit.badge("Ready").icon("checkmark").color("success")` share the same
caption formatter. Use `.trailing_icon("arrow.right")` after a label.
`sm`, `md` and `lg` set standalone control heights to 30, 36 and 42 points.
`.read_only()`, `.copyable()` and `.clearable()` configure text inputs.
Use `.copyable()` on code blocks for a shortened preview and a button
that copies the full literal text.
The host handles `copy` actions by writing `action.name` to the clipboard.
Forward `.FocusItem(id)` to `cmds.focus(id)` for keyboard menu navigation.
The Adria host also implements nested panel dismissal and `.confirm_discard()`.

The [recipe guide](../docs/recipes.md) covers form validation, typed resource
actions and other page-level helpers which run inside the PsychoScript worker.

## Handle events

Attach `.hover_popover(kit.popover("",[kit.text("Details")]))` to a component for a floating preview, or `.on_hover(kit.increment("visits"))` for an action on pointer entry. The host tracks the trigger and panel bounds while the preview is open.

Use `kit.accordion_group([kit.accordion("first","First",[kit.text("Details")]), kit.accordion("second","Second",[kit.text("More")])])` for independently expandable sections with dividers. `kit.mount` creates the numeric bindings. Supply `kit.number_binding("first",1)` to start the first section open.

Dialogs and drawers close when the user clicks the backdrop. Chain `.dismissible(false)` to ignore outside clicks, for example `kit.drawer("Edit",[kit.input("name")]).dismissible(false)`. Escape and the close button still work.

Use `ui.View<kit.Msg>` directly or wrap the view with `v.scope("settings",wrap)` to translate messages to your app's enum. The scope adds a segment to control IDs. The optional final index in `w.view(width,mut v,index)` identifies the widget in events.

- `.Act(index,action)`: `kit.apply(mut w.state,action)` performs local set, increment, clear and toggle actions. It returns false for missing requirements, pending confirmations and unsupported actions.
- `kit.action_gate(w.state,action,confirmed)` checks required bindings before confirmation. It returns `.Invalid` for a missing binding, `.Required(name)` for a blank or zero value, `.Confirm` for a pending prompt or `.Ready`. Pass `true` only after approval. The check does not modify the action or state.
- `.Input(index,name,value)`: `kit.edit(mut w.state,name,move value)` updates a text field.
- `.Change(index,name,value,after)`: call `kit.edit(mut w.state,name,move value,true)` to allow numeric fields too. Dispatch `after` only if the edit succeeds.

Use `kit.date_time_picker("start")` for local `YYYY-MM-DDTHH:MM` values. Select menus filter options by default; `kit.select("team",["Design","Sales"]).searchable(false)` hides the field.

The host handles navigation, confirmations, documents, scripts, drag events and overlay state. Render `kit.show_panel` and `kit.show_popover` above the content. Date controls use the popover stack: call `kit.start_picker` on open and dispatch the result of `kit.update_picker` on commit. See [Adria's adapter](../app/advanced.blood) and [event handler](../app/main.blood).

## Use Kit in another workspace

Copy `kit/` beside your app, include both directories in `workspace.blood`, and add `Dep { name:"kit" }` to the app's dependencies. Keep your direct `ui` dependency when using `ui.View`. Run `blood pkg lock` from the workspace root. The library can also be consumed from a Git revision containing this directory via Blood's `.Git` source with `path:"kit"` and repository access.

Use `blood map 'kit.*' --sig` to browse the API. [Fluent constructors](fluent.blood) take typed arguments and arrays of children. Invalid collections fall back to empty text. The [catalog test](fluent_tests.blood) constructs and renders an example of every kind. Run `blood test kit` to check the package.
