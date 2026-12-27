---
title: toggle
---
# toggle

Press the labeled control to toggle 0 or 1.

<iframe title="Interactive toggle playground" src="../../assets/live/preview.html?toggle" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/toggle.js
```

Adria loads [toggle.state.json](/assets/pages/toggle.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.toggle(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.variant(style)` | Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color. |
| `.onChange(action)` | Run after the binding changes. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |

## Snapshot schema

**toggle** · Name of an integer state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": 1
}
```

### Detail

```json
{
  "toggle": "value",
  "label": "Send updates",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/toggle.js) · [Native fixture](/assets/scenes/toggle.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
