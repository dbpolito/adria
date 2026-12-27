---
title: colorPicker
---
# colorPicker

Choose a semantic color. Display the result with a swatch.

<iframe title="Interactive colorPicker playground" src="../../assets/live/preview.html?colorpicker" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/colorpicker.js
```

Adria loads [colorpicker.state.json](/assets/pages/colorpicker.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.colorPicker(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.description(text)` | Show help below the control. Supports {field} templates. |
| `.error(message)` | Replace the description with inline feedback. An empty string restores help. Validate separately. |

## Snapshot schema

**colorPicker** · Name of a string state field

### Widget state

```json
{
  "value": "mint"
}
```

### Detail

```json
{
  "colorPicker": "value"
}
```

[Page source](/assets/pages/colorpicker.js) · [Native fixture](/assets/scenes/colorpicker.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
