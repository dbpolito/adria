# Scene schema

This is the JSON snapshot format for saved scenes, native fixtures and data producers. In [PsychoScript pages](scripting.md), use fluent builders for all components. For example, `ui.text("{used}% used").size("display")` produces the first detail node below. Containers such as `ui.column(first, second)` and `ui.column([first, second])` both serialize their children as an array. The SDK maps `ui.page().preview(summary).detail(content)` to the corresponding widget views.

Save this as `capacity.json`. The slider writes `used`; the metric and both previews read it. Click Reset to set it to zero.

```json
{
  "title": "Capacity",
  "widgets": [{
    "id": "storage",
    "title": "Storage",
    "position": [0, -150, 0.6],
    "state": {"used": 64},
    "compact": {"text": "{used}%"},
    "preview": {"progress": "{used}", "color": "mint"},
    "detail": {"column": [
      {"text":"{used}% used","size":"display"},
      {"slider": "used"},
      {"button": "Reset", "onClick": {"set": "used", "to": 0}}
    ]}
  }]
}
```

```sh
./adria --validate capacity.json
./adria --scene capacity.json
```

## Document

One UTF-8 JSON object, up to 512 KiB (524,288 bytes). `title` is a nonblank string of up to 64 bytes. `widgets` contains 1–32 widgets. Both fields are required. Unknown and duplicate fields are rejected. Identifiers use 1–40 ASCII letters, digits, underscores or hyphens.

## Widget

| Required key | Type and meaning |
| --- | --- |
| `id` | Unique identifier, stable across updates and navigation |
| `title` | Nonblank string, up to 64 bytes |
| `position` | `[centerX, centerY, depth]`, x and y from −50,000 to 50,000, positive right and down. Depth 0–1. Keep clear of the central hub. |
| `group` | Optional constellation name, up to 48 UTF-8 bytes. Widgets with the same name move together. Omit or use `""` to detach. |
| `preview` | Short node for the canvas |
| `detail` | One interactive root node for the focused page |

| Optional key | Type and meaning |
| --- | --- |
| `compact` | Node for distant zoom. Defaults to the title. |
| `wide` | Boolean. Increases default dimensions from 280×186 to 346×186. |
| `dimensions` | `[width,height]`, 180–900 by 100–700 points. `[]` restores automatic sizing. |
| `color` | Semantic name or `#RRGGBB`, default `lilac` |
| `initialState` | Starting JSON object for a page. Stored separately when it differs from live state. On load, saved values override starting values. Objects merge recursively and saved arrays replace whole arrays. |
| `state` | Live values, up to 128 top-level JSON fields, including records and arrays. Scalar controls bind integers (0–100) or strings (≤1,024 bytes each). |
| `schema` | Optional exact type declaration for `state`. See [page inputs](scripting.md). |
| `drop` | Name of a string field to receive the ID of a widget dropped here. The source returns to its original position. |
| `program` | JavaScript source, ≤131,072 bytes. Requires script mode to run. |

## Nodes

Each view has one root. A widget can supply up to 512 nodes across the views. Root depth is zero and the maximum depth is nine. Use a [column](components/column.md) to combine several nodes. Each node has one component payload and optional properties. The [reference](components/index.md) lists component keys and payload types.

| Property | Allowed values | Applies to |
| --- | --- | --- |
| `key` | Identifier unique among siblings | Stable identity. For script replacement use a unique key across the target views. |
| `show`, `equals` | Numeric field name and matching integer, default 1 | Conditional visibility |
| `label`, `hint` | String template for label; hint ≤200 bytes | Labels, prompts, lane names |
| `color` | `ink`, `muted`, `accent`, `mint`, `lilac`, `amber`, `blue`, `rose`, `success`, `warning`, `info`, `danger` or hex | Text and accents; defaults to ink |
| `size`, `weight` | `small`, `body`, `title`, `display`; `regular` or `medium` | Basic text |
| `align` | `start`, `center`, `end` | Text and row content |
| `variant` | `outline` (default), `primary`, `filled`, `ghost`, `subtle`, `danger` | Buttons, icon buttons, toggles, dropdown and popover triggers. Dialog primary actions default to `primary`. |
| `size` | `sm`, `md`, `lg` | Standalone controls and badges |
| `icon`, `trailingIcon` | Symbol name or glyph, ≤32 bytes each | Button, badge and panel captions. Text and number inputs accept a leading icon. |
| `shortcut` | One letter A–Z | Button in an open dropdown or focused standalone button. Inputs use Ctrl/Command + Shift + letter. |
| `icons`, `badges` | One string per option | Tabs and sidebars |
| `presence` | `online`, `away`, `busy`, `offline` | Avatar |
| `description`, `error` | String templates | Fields. A nonempty error replaces the description. |
| `descriptions` | One template per option | Select menu, in original order |
| `prefix`, `suffix` | Single-line literal, ≤48 bytes | Input and number |
| `readOnly`, `copyable`, `clearable` | Boolean, default false | Text and number inputs. Only text inputs support clearing. |
| `panelWidth`, `confirmDiscard` | 200–1200 points and an optional prompt | Dialogs and drawers |
| `disabledDates`, `sundayFirst` | Up to 100 ISO dates; boolean | Calendar, date and date-time pickers, range endpoints |
| `gap`, `pad`, `radius` | 0–40, 0–64, 0–60; defaults 12, 16, 10 | Spacing and surfaces |
| `height`, `breakpoint` | 48–1,000 and 200–1,800; defaults 200 and 540 | Scroll regions, panels, responsive layouts |
| `minWidth` | 40–1,800; default 88 | Minimum cell width before a row or grid wraps |
| `style` | `bullets`, `numbered`, `logs` for read-only lists; `chips` requires a numeric `bind` | List presentation |
| `columns`, `limit` | 1–6 and 1–24; defaults 2 and 8 | Grids, boards and paged records |
| `min`, `max`, `step` | Integers with 0 ≤ min < max ≤ 100, step 1–100; defaults 0, 100, 1 | Range controls |
| `options` | 1–20 strings, with component-specific constraints. [Select](components/select.md) also accepts groups of the form `{label, options}` with up to 512 total choices (indices 0–511). | Choices, headings, series and formats |
| `tone` | `info` (default), `success`, `warning`, `error`, `neutral` | [Callout](components/callout.md) icon and default color |
| `bind` | Usually a state name; links take a widget ID | Selection, expansion, ordering or navigation |

The [recipe helpers](recipes.md) build ordinary nodes. Form rules, decimal
precision and page density are evaluated by the SDK before serialization.

Properties only affect components that implement them. Controls take **field names** as payloads. Use **templates** in display strings. Ordinary template strings, labels, options and table cells are limited to 480 bytes each. Code and Markdown have their own limits. See [state and actions](actions.md) for events, validation and atomic patches.
