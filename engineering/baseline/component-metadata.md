# Component metadata: tracing `ui.slider`

The slider binds its first argument to an integer state field. The gallery
example starts with `value: 65` and renders:

```js
ui.slider("value").color("accent").step(1)
```

`65` and `"accent"` are example choices. The explicit step happens to match
the runtime default. The example has no user callback.

## From the catalog to discovery

1. `scripts/catalog.mjs` uses `add` and the shared `num` schema to record
   the example state, detail, section and behavior. `scripts/gallery-sources.mjs`
   turns the first detail key into a constructor and subsequent keys into
   chained calls. `gallerySources()` returns the view, formatted function,
   initial state and field names. Here `fields` is `["value"]`; it lists
   example state keys, so it cannot specify binding types or constraints.
2. `scripts/showcase-page.mjs` uses the view and defaults for
   `examples/showcase.js` and saves source and fields in
   `examples/gallery-sources.json`. `scripts/docs.mjs` compiles the showcase
   and individual pages, producing `docs/assets/pages/slider.js`,
   `docs/assets/scenes/slider.json` and `docs/components/slider.md`. It also
   explains slider timing separately in the state guide.
3. `scripts/guide.mjs` (`buildGuide`) joins the saved source and fields to
   the current catalog entry by key. `pageSource` adds defaults from
   `entry.state`. `constructor` infers `ui.slider(field)` from the English
   schema prefix `Name of `. `reference` adds signatures and descriptions
   from `scripts/modifiers.js` and `scripts/modifier-help.js`.
4. `scripts/author.mjs` defines the MCP tools. `app/author.blood` serves the
   embedded guide: `search_components({query:"slider"})` finds the name;
   `describe_component({name:"slider"})`, `get_guide({topic:"ui.slider"})`
   and `adria guide ui.slider --json` expose the same card. A stale gallery
   file can pair old source with new defaults even when every key exists.

## From the editor to Kit and back

- **Methods.** `scripts/modifiers.js` combines `range` and `change` for
  `slider`: `key`, `show`, `equals`, `onHover`, `color`, `min`, `max`,
  `step`, `onChange`, `reactive`. `web/code.mjs` (`completeModifier`) uses
  this table and `modifierHelp` for chained completions and descriptions.
  No slider-specific completion branch is needed.
- **SDK.** `scripts/primitives.js` reads `component_keys` and
  `reactive_change_keys` from `kitmodel/primitives.blood`. `embedSdk` injects the
  modifier and reactive tables into `scripts/sdk.js`. The SDK creates builders
  from the modifier keys. The scalar builder stores `{slider:"value"}` and
  rejects extra constructor arguments. `register` supplies
  `onChange:{script:"mount"}` unless a handler exists or `.reactive(false)`
  disables automatic refresh. An explicit `.key("level").onChange(fn)`
  registers `onChange:level` instead. The handler reads `state.value`;
  the slider supplies no separate value or index payload.
- **Parser.** `scene/board.blood` reads integer `min`, `max`, `step` with
  defaults `0`, `100`, `1`. It requires `0 ≤ min < max ≤ 100` and
  `1 ≤ step ≤ 100`. The slider field goes into `n.text`; it must resolve to
  a numeric binding with ceiling at most 100. The parser installs a `set`
  action for that name. `kit.supports_change` gates `onChange`, whose parsed
  action goes into `n.change`.
- **Rendering and events.** `kit/components.blood` clamps the bound value
  for display and draws the track and thumb as a fraction of `max - min`.
  Dragging clamps the pointer fraction, rounds to the nearest step measured
  from `min`, then caps the result at `max`. Intermediate events use
  `kit/toolkit.blood`’s `set_value` (`.Act` with `set`). Cancel emits
  nothing and does not undo earlier moves. End calls `control_value`: with
  no change action it sends another `set`; otherwise it emits `.Change`
  with the field, value as text and follow-up action. `app/components.blood`
  forwards the message. In `app/main.blood`, after interaction guards pass,
  `.Change` calls `kit.edit` with numeric edits enabled before dispatching
  `component_action`. This gives the release handler the updated binding.

## Consolidation

The trace above describes the baseline. The integer controls now share
`scripts/field-catalog.js`, a browser-safe part of `scripts/catalog.mjs`.
It supplies argument and binding metadata, examples, supported properties
and callback descriptions. Guide signatures use `constructorArgument` instead
of inspecting prose. To change range defaults, update the field catalog,
run `node scripts/range-defaults.mjs`, and check in `kitmodel/range_defaults.blood`.
The native parser and fluent Kit constructors use those constants.
`scripts/field-catalog.test.mjs` compares generated gallery programs with
the embedded examples, exercises native bounds and checks event support.
`scripts/author.test.mjs` validates every discovered program and tests
button, slider and Kanban callbacks in isolation.

### Original duplication

| Repeated fact | First change |
| --- | --- |
| Integer field in catalog prose, guide signature heuristic and parser checks | Give the slider entry a structured argument (`field`, integer, maximum binding ceiling 100). Derive the signature and schema from it. Keep example state independent. |
| Range defaults in `kitmodel/node.blood` and `scene/board.blood`; limits also in `kitmodel/fluent.blood`’s `Node.range` | Define shared range descriptors in the catalog with defaults, bounds and `min < max`. Generate reference help and boundary fixtures. Have the parser use Kit node defaults for omitted values. Preserve fluent clamping and parser rejection as separate behaviors. |
| Change support in the modifier table and Kit reactive list; release timing in catalog prose, modifier help, state guide and renderer | Record `onChange` with automatic refresh, release timing, binding updated first and no event arguments. Derive the slider method group and help from this record. Check Kit membership and event behavior against it. |

Keep drawing, input handling and validation in Blood.

## Tests to add

1. Extend `scripts/author.test.mjs` beyond its guide method checks and
   page/helper discovery loop. Search for `slider`, compare the three card
   surfaces above, validate the returned `source` with `validate_app`, and
   render it in a temporary workspace. Assert `value: 65`, the bound field
   and automatic `mount`. Compare editor methods and help to the card.
2. Add a callback example using a catalog `view` with key `level` and a
   handler that copies `state.value` to `state.seen`. Validate and load that
   source, then call `simulate_action` with the temporary app ID, the
   rendered `onChange.script` and `state:{value:70}`. Expect `seen:70`
   and unchanged saved state. Simulation patches state before dispatch;
   it cannot establish pointer timing.
3. In Blood, parse omitted and explicit defaults, valid endpoints, missing
   and string bindings, a ceiling above 100, inverted or equal bounds and
   steps 0 and 101. Compare valid results with `kit/fluent_tests.blood`
   and test invalid fluent ranges for clamping.
4. Extend the scene drag in `app/dashboard_tests.blood` with a nonzero
   minimum and step greater than one. Assert snapped state during movement,
   zero callbacks before release, one callback observing the final value,
   and no callback on cancel. Cover `.reactive(false)` without a handler
   to verify that dragging still writes the binding.
