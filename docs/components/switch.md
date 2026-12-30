---
title: switch
---
# switch

Flip a binary setting between 0 and 1.

<iframe title="Interactive switch playground" src="../../assets/live/preview.html?switch" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/switch.js
```

## Modifiers

Type a dot after `ui.switch(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.onChange(action)` | Run after the binding changes. The callback reads state and receives no arguments. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |

## Snapshot schema

**switch** · Name of an integer state field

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
  "switch": "value",
  "label": "Send updates",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/switch.js) · [Native fixture](/assets/scenes/switch.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
