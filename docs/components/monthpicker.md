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

Adria loads [monthpicker.state.json](/assets/pages/monthpicker.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.monthPicker(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.hint(…)`, `.year(…)`, `.month(…)`, `.onChange(…)`, `.reactive(…)`.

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
