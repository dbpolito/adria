---
title: monthPicker
---
# monthPicker

Browse years and choose a month to write `YYYY-MM`. Escape or a click outside cancels.

<iframe title="Interactive monthPicker playground" src="../../assets/live/preview.html?monthpicker" loading="lazy" style="display:block;width:100%;height:660px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/monthpicker.js
```

## Modifiers

Type a dot after `ui.monthPicker(…)` in the editor for suggestions.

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
| `.hint(text)` | Placeholder for an empty value. |
| `.year(year)` | Calendar year. |
| `.month(month)` | Month number, from 1 (January) to 12 (December). |
| `.onChange(action)` | Run after the binding changes. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |

## Snapshot schema

**monthPicker** · Name of a string state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": "2026-12"
}
```

### Detail

```json
{
  "monthPicker": "value",
  "label": "Billing month",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/monthpicker.js) · [Native fixture](/assets/scenes/monthpicker.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
