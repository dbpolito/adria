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

Type a dot after `ui.dateTimePicker(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.hint(…)`, `.year(…)`, `.month(…)`, `.onChange(…)`, `.reactive(…)`.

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
