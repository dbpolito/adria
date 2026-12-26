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

Type a dot after `ui.colorPicker(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.label(…)`.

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
