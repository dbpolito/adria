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

Adria loads [timepicker.state.json](/assets/pages/timepicker.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.timePicker(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`.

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
