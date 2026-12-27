---
title: reorder
---
# reorder

Use the arrows to swap adjacent items. The field stores a comma-separated permutation of zero-based indices.

<iframe title="Interactive reorder playground" src="../../assets/live/preview.html?reorder" loading="lazy" style="display:block;width:100%;height:510px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/reorder.js
```

Adria loads [reorder.state.json](/assets/pages/reorder.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.reorder(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.description(text)` | Show help below the control. Supports {field} templates. |
| `.error(message)` | Replace the description with inline feedback. An empty string restores help. Validate separately. |
| `.options(items)` | Supply the labels or configuration in display order. |
| `.onChange(action)` | Run after the binding changes. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |

## Snapshot schema

**reorder** · Name of a string state field. Required `options`: 1–20 strings.

Accepts one `onChange` action.

### Widget state

```json
{
  "value": "1,0,2"
}
```

### Detail

```json
{
  "reorder": "value",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ],
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/reorder.js) · [Native fixture](/assets/scenes/reorder.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
