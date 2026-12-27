---
title: dateTimePicker
---
# dateTimePicker

Choose a day, enter a 24-hour time (`HH:MM`) and click Apply. The field writes local `YYYY-MM-DDTHH:MM` without a time zone and fires `onChange` once. Escape or a click outside discards edits.

<iframe title="Interactive dateTimePicker playground" src="../../assets/live/preview.html?datetimepicker" loading="lazy" style="display:block;width:100%;height:780px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/datetimepicker.js
```

Adria loads [datetimepicker.state.json](/assets/pages/datetimepicker.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.dateTimePicker(…)` in the editor for suggestions.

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
| `.hint(text)` | Placeholder for an empty value. |
| `.year(year)` | Calendar year. |
| `.month(month)` | Month number, from 1 (January) to 12 (December). |
| `.onChange(action)` | Run after the binding changes. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |
| `.disabledDates(dates)` | Up to 100 YYYY-MM-DD dates unavailable as individual days or range endpoints. |
| `.sundayFirst(boolean)` | Start weeks on Sunday instead of Monday. |

## Snapshot schema

**dateTimePicker** · Name of a string state field

Accepts one `onChange` action.

### Widget state

```json
{
  "start": "2026-12-15T14:30"
}
```

### Detail

```json
{
  "dateTimePicker": "start",
  "label": "Starts at",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/datetimepicker.js) · [Native fixture](/assets/scenes/datetimepicker.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
