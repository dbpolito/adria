---
title: timePicker
---
# timePicker

Adjust hours and minutes. Store HH:MM.

<iframe title="Interactive timePicker playground" src="../../assets/live/preview.html?timepicker" loading="lazy" style="display:block;width:100%;height:485px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/timepicker.js
```

## Modifiers

Type a dot after `ui.timePicker(…)` in the editor for suggestions.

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

## Snapshot schema

**timePicker** · Name of a string state field

### Widget state

```json
{
  "value": "14:30"
}
```

### Detail

```json
{
  "timePicker": "value"
}
```

[Page source](/assets/pages/timepicker.js) · [Native fixture](/assets/scenes/timepicker.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
