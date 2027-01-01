# Portable Kit model

Roadmap P1 §7, field inventory for `kit/model.blood`. A headless caller needs
the same compiled tree, defaults, bindings and action descriptions as the
renderer. Four fields belong to the running view: `Node.opener`, `Widget.theme`,
`Widget.card_drag` and `Widget.card_offsets`. Portability and persistence are
separate questions: a compiled node can be useful without a window even when
the scene writer never emits its fields directly.

## Portable fields

| Type | Fields | Meaning and dependencies |
| --- | --- | --- |
| `Binding` | `name`, `value`, `text`, `json`, `ceiling` | Named integer, optional string or raw JSON. `ceiling` constrains scalar edits. `state_index` finds any value; `binding` excludes raw JSON and `numeric` additionally excludes strings. |
| `Action` | `kind`, `name`, `amount`, `text` | Operation and typed arguments. A script name or body is data; execution stays with the host. |
| `Action` | `confirm`, `required`, `sequence`, `undo`, `progress` | Confirmation text, required field names, ordered and undo `Vec<Action>` trees, progress binding. Preserve order and validation. |
| `Action` | `dismiss_layer`, `keep_parent` | Compiled instructions for the host. Dialog buttons and menu/picker actions can acquire these during construction. The open layer stack and focus history live in the UI. |
| `Widget` | `id`, `title`, `group`, `x`, `y`, `depth`, `wide`, `dimensions`, `color` | Identity and saved canvas placement, size and accent. A drag can change placement; pointer coordinates and resolved colors have separate lifetimes. |
| `Widget` | `state`, `initial_state`, `schema`, `program`, `drop` | Live `Vec<Binding>`, page defaults snapshot, schema JSON, program source and drop target field. |
| `Widget` | `compact`, `preview`, `detail`, `sources` | Three compiled `Node` roots and their corresponding author JSON strings, in that order. |

### `Node`

These groups include both author inputs and values derived while compiling
them. Keep the latter reproducible from the same scene and state. For example,
`selected` can be an explicit card property and `selection` a table binding;
neither requires the renderer's text selection or focus state.

| Purpose | Portable fields |
| --- | --- |
| Identity, content and children | `kind`, `key`, `text`, `label`, `kids`, `trail`, `callout_prefix` |
| Presentation | `color`, `variant`, `size`, `align`, `weight`, `list_style`, `selected`, `icon`, `trailing_icon`, `shortcut`, `presence`, `icons`, `badges` |
| Layout constraints | `horizontal`, `preferred_width`, `max_width`, `min_width`, `fixed_height`, `item_height`, `reserve`, `tracks`, `wrap`, `gap`, `pad`, `radius`, `height`, `columns`, `medium_columns`, `large_columns`, `breakpoint`, `explicit_breakpoint`, `sidebar_width`, `mobile_pane`, `menu_overflow` |
| Panels and dialogs | `dialog_title`, `dismissible`, `footer`, `actions_align`, `panel_width`, `confirm_discard`, `hover_panel` |
| Actions and conditions | `action`, `change`, `submit`, `hover_action`, `card_move`, `column_move`, `disabled`, `loading`, `show`, `equals` |
| Fields, choices and dates | `bind`, `options`, `groups`, `searchable`, `hint`, `description`, `error`, `prefix`, `suffix`, `read_only`, `clearable`, `copyable`, `disabled_dates`, `sunday_first`, `min`, `max`, `step`, `year`, `month` |
| Tables and records | `column_defs`, `rows`, `filter`, `selection`, `visible`, `widths`, `editable`, `expanded`, `sort`, `page`, `limit`, `total_rows` |
| Lanes and drag configuration | `templates`, `handles`, `headers`, `drag_groups`, `sortable`, `lane_ids`, `lane_names`, `descriptions`, `lanes`, `lane_rows` |
| Chart and drawing inputs | `samples`, `dynamic_samples`, `points`, `series` |

`kids`, `headers`, `footer` and `hover_panel` recurse into `Node`, as does
`TableColumn.cells`. Keep `TableColumn.{width,align,sortable,searchable}` and
`OptionGroup.{label,first}` with the tree. `action` defaults to `Action {}`;
the other action slots are optional. Preserve the generated `RANGE_MIN`,
`RANGE_MAX`, `RANGE_STEP` defaults (0, 100, 1) from `kitmodel/range_defaults.blood`.
The remaining fields use standard values, vectors, options and tuples.

## Drawing and live interaction

| Field | Owner and lifetime |
| --- | --- |
| `Widget.theme` | Drawing. `kit/design.blood` resolves `Theme.light`, `paper`, `surface`, `elevated`, `text`, `muted`, `accent` from appearance and accent. Keep the resolved palette available to drawing and honor the optional theme passed to `kit.mount`. |
| `Node.opener` | Focus restoration. `kit/button_group.blood` sets a `ui.Id` on the layer; `app/advanced.blood` restores focus on close unless the ID is `ui.Id.none()`. Carry it with that layer instance. |
| `Widget.card_drag` | Active gesture. `kit/kanban.blood` defines `CardDrag`; `app/kanban.blood` tracks it through movement and release. The copied `field`, `title`, `description`, `item`, `source`, `row`, `view: Vec<Node>` belong to the gesture along with `width`, `height`, `start: Point`, `x`, `y`, `moving`, `column`, `can_drag`, `target`, `slot`. `Point` is just two floats (`x`, `y`). Only committed moves change application data. |
| `Widget.card_offsets` | Board and lane scroll positions (`Map<str,f32>`). `app/updates.blood` carries offsets across updates by widget identity. Preserve that continuity when moving them out of `Widget`; exclude them from saved scenes. |

`opener` carries only the opaque bits of the opener ID; the renderer
converts to and from `ui.Id` at the layer boundary. `Theme` and `CardDrag`
remain in the renderer. Keep measured
geometry, animation, pointer events, focus commands and `kit.Msg` translation
on the renderer side.

## Package boundary

`scene` depends only on `kitmodel`. `adria.decode_scene` validates a
snapshot and returns a `Scene` containing `SceneWidget` values. This step
has no host capabilities. `app/board.blood` moves the validated fields into
`kit.Widget`, where theme, drag and scrolling state have renderer defaults.
`widget_json` still writes the saved format from the original root sources.
`node scripts/check-kitmodel.mjs` builds these two packages in isolation
and checks decoding and edits on native and WASM.

`workspace.blood` pins Blood 0.0.30. Its shared namespace support lets a
portable package and the existing renderer package both contribute to
`namespace kit`. Define each model type once in the portable package. Have
the renderer depend on it, keeping `motion`, `ui`, FFI and relayout callbacks
from `kit/package.blood` on the renderer side. Check visibility from existing
callers as well as from the new package; sharing a namespace does not remove
the need to declare dependencies.

Keep `InvalidBoard.{message,path}`, binding lookup, interpolation, `bound`
and `state_json` with the model. `kitmodel/state.blood`'s `apply` and `edit` also
operate on plain bindings. `scene/board.blood` additionally calls constructors
such as `kit.text` and `kit.toast`, component lists, variant predicates, date
parsing and callback checks. Those helpers must be reachable without drawing
for a headless decoder. Blood 0.0.30 resolves dot calls on `Node` in its
declaring package. `kitmodel/fluent.blood` therefore contains the constructors,
modifiers and state inference. `kit/fluent.blood` owns `mount(...,theme)`
and `Widget.view(...,ui.View)`.
Keep the public call pattern in `examples/counter/main.blood`: build with
`kit.*`, mount a `kit.Widget`, draw with `w.view`, apply `.Act` to `w.state`.

## Serialization and regression checks

- **Scene round trip.** `scene/board.blood` reads actions and nodes from each
  root. `widget_json` writes `position: [x,y,depth]` and `write_roots` emits
  nonempty `sources`, preserving concise JSON syntax. Missing `compact`
  compiles to a title fallback but stays absent on save. A fluent mount has
  empty `sources`. Avoid serializing compiled structs or inferred action
  flags. Preserve default omissions (empty group/dimensions, false `wide`,
  `lilac` color). Keep `app/toolkit_tests.blood`'s all-page round trip and
  both render widths, `app/advanced_tests.blood`'s styling, drop, resize and
  structured-data cases, and `app/updates_tests.blood`'s selective patches.
- **State fidelity.** `read_state` infers `ceiling` (100 or `MAX_CHOICES - 1`
  for select fields). Strings over 1024 bytes, out-of-range integers and
  other nonscalar control values stay raw. `kit.state_json` writes by name:
  nonempty `json` first, then present `text` (including `""`), otherwise
  `value`. Preserve nested custom fields and opaque record IDs through edits;
  keep the external-ID moves and invalid-ID checks in `app/kanban_tests.blood`.
- **Page defaults.** `read_widget` hydrates named pages from `initialState`
  and live `state`. Full snapshots write nonempty live state and distinct
  defaults. Layout mode omits both, substitutes a `source` discriminator for
  `program` and skips named-page roots. Keep `app/initial_state_tests.blood`
  for repeated edits, reload, missing defaults, arrays, falsy values and
  schema failures, and `app/storage_tests.blood` for source/SQLite separation.
- **Behavior.** Retain `kit/fluent_tests.blood` for typed mount defaults,
  nested actions, parent handling and scalar updates. Keep ordered actions,
  undo and dialog restoration in `app/advanced_tests.blood`, plus pixel
  scrolling, preview and release in `app/kanban_tests.blood`. Exercise the
  data assertions headlessly and keep the interaction checks with the UI.
