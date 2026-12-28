---
title: select
---
# select

Open the menu and type to filter by option name. Search ignores case. Use `.searchable(false)` to hide the search field. Supply strings or groups as shown below. Filtering keeps the original zero-based index across groups, skipping headings. Research is always index 2.

<iframe title="Interactive select playground" src="../../assets/live/preview.html?select" loading="lazy" style="display:block;width:100%;height:796px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/select.js
```

## Modifiers

Type a dot after `ui.select(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.description(text)` | Show help below the control. Supports {field} templates. |
| `.error(message)` | Replace the description with inline feedback. An empty string restores help. Validate separately. |
| `.options(items)` | Pass strings or groups with label and options. The binding stores a zero-based index. |
| `.onChange(action)` | Run after the binding changes. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |
| `.searchable(boolean)` | Pass false to hide the search box. Filtering preserves original indexes. |
| `.descriptions(lines)` | Provide one line per option, in original order. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.validate(check)` | In ui.form, return an error string or an empty string for the bound value. |

## Snapshot schema

**select** · Name of an integer state field. Use 1–20 strings or an array of groups with a `label` and a nonempty `options` array (up to 512 choices across all groups).

Accepts one `onChange` action.

### Widget state

```json
{
  "team": 1
}
```

### Detail

```json
{
  "select": "team",
  "description": "Choose the team that owns this project.",
  "options": [
    {
      "label": "Product",
      "options": [
        "Design",
        "Engineering"
      ]
    },
    {
      "label": "Insights",
      "options": [
        "Research",
        "Analytics"
      ]
    }
  ],
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/select.js) · [Native fixture](/assets/scenes/select.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
