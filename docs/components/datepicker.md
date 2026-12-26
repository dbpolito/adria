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

Adria loads [datepicker.state.json](/assets/pages/datepicker.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.datePicker(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.hint(…)`, `.year(…)`, `.month(…)`, `.onChange(…)`, `.reactive(…)`.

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
