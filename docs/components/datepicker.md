---
title: datePicker
---
# datePicker

Click the field to open an anchored [calendar](calendar.md). Use ‹ and › to browse months or « and » to jump a year. Picking a day writes `YYYY-MM-DD` and fires `onChange`. Escape or a click outside cancels. An empty or invalid date shows `hint` and opens at `year` and `month` (default January 2026). Supported years: 1900–2400. Use `.reactive(false)` inside a dialog to defer refreshing the page until submission.

<iframe title="Interactive datePicker playground" src="../../assets/live/preview.html?datepicker" loading="lazy" style="display:block;width:100%;height:734px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/datepicker.js
```

## Modifiers

Type a dot after `ui.datePicker(…)` in the editor for suggestions.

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
| `.disabledDates(dates)` | Up to 100 YYYY-MM-DD dates unavailable as individual days or range endpoints. |
| `.sundayFirst(boolean)` | Start weeks on Sunday instead of Monday. |

## Snapshot schema

**datePicker** · Name of a string state field

Accepts one `onChange` action.

### Widget state

```json
{
  "due": "2026-12-15"
}
```

### Detail

```json
{
  "column": [
    {
      "datePicker": "due",
      "label": "Due date",
      "hint": "Choose a date",
      "onChange": {
        "script": "mount"
      }
    },
    {
      "text": "Selected: {due}",
      "size": "small",
      "color": "muted"
    }
  ]
}
```

[Page source](/assets/pages/datepicker.js) · [Native fixture](/assets/scenes/datepicker.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
