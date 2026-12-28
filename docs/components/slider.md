---
title: slider
---
# slider

Drag to change the value. `onChange` fires on release.

<iframe title="Interactive slider playground" src="../../assets/live/preview.html?slider" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/slider.js
```

## Modifiers

Type a dot after `ui.slider(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.min(value)` | Lower bound of the control. |
| `.max(value)` | Upper bound of the control. |
| `.step(amount)` | Amount to change per step. |
| `.onChange(action)` | Run on release, after the slider updates its binding. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |

## Snapshot schema

**slider** · Name of an integer state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": 65
}
```

### Detail

```json
{
  "slider": "value",
  "color": "accent",
  "step": 1,
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/slider.js) · [Native fixture](/assets/scenes/slider.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
