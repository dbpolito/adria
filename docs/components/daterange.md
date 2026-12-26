---
title: dateRange
---
# dateRange

Choose two days, in either order, to write `YYYY-MM-DD/YYYY-MM-DD` in chronological order. Browse across months between clicks. Escape or a click outside cancels.

<iframe title="Interactive dateRange playground" src="../../assets/live/preview.html?daterange" loading="lazy" style="display:block;width:100%;height:750px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/daterange.js
```

Adria loads [daterange.state.json](/assets/pages/daterange.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.dateRange(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.hint(…)`, `.year(…)`, `.month(…)`, `.onChange(…)`, `.reactive(…)`.

## Snapshot schema

**dateRange** · Name of a string state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": "2026-12-01/2026-12-20"
}
```

### Detail

```json
{
  "dateRange": "value",
  "label": "Travel dates",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/daterange.js) · [Native fixture](/assets/scenes/daterange.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
