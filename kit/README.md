# Kit for Blood UI

Kit provides fluent constructors for the 112 components Adria renders on desktop and in WebAssembly. Its only direct dependency is Blood's `ui` package. The library has no application entry point and runs without Node, PsychoScript or OpenCode.

## Try the counter

With Blood 0.0.23, run `blood pkg fetch` and `blood run counter.main` on macOS or Windows. On Linux, run `make counter` then `./counter` to use the [Linux build settings](../README.md#linux). The [counter](../examples/counter/main.blood) is a separate workspace member. Its [manifest](../examples/counter/package.blood) shows the dependencies for a desktop window.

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

## Handle events

Use `ui.View<kit.Msg>` directly or wrap the view with `v.scope("settings",wrap)` to translate messages to your app's enum. The scope adds a segment to control IDs. The optional final index in `w.view(width,mut v,index)` identifies the widget in events.

- `.Act(index,action)`: `kit.apply(mut w.state,action)` performs local set, increment, clear and toggle actions. It returns false for missing requirements, pending confirmations and unsupported actions.
- `.Input(index,name,value)`: `kit.edit(mut w.state,name,move value)` updates a text field.
- `.Change(index,name,value,after)`: call `kit.edit(mut w.state,name,move value,true)` to allow numeric fields too. Dispatch `after` only if the edit succeeds.

The host handles navigation, confirmations, documents, scripts, drag events and overlay state. For dialogs, popovers and dates, render `kit.show_panel`, `kit.show_popover` and `kit.date_panel` above the content. See [Adria's adapter](../app/advanced.blood) and [event handler](../app/main.blood).

## Use Kit in another workspace

Copy `kit/` beside your app, include both directories in `workspace.blood`, and add `Dep { name:"kit" }` to the app's dependencies. Keep your direct `ui` dependency when using `ui.View`. Run `blood pkg lock` from the workspace root. The library can also be consumed from a Git revision containing this directory via Blood's `.Git` source with `path:"kit"` and repository access.

Use `blood map 'kit.*' --sig` to browse the API. [Fluent constructors](fluent.blood) take typed arguments and arrays of children. Invalid collections fall back to empty text. The [catalog test](fluent_tests.blood) constructs and renders an example of every kind. Run `blood test kit` to check the package.
