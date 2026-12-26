---
title: slider
---
# slider

Drag to change the value. `onChange` fires on release.

<iframe title="Interactive slider playground" src="../../assets/live/preview.html?slider" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/slider.js
```

Adria loads [slider.state.json](/assets/pages/slider.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.slider(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.min(…)`, `.max(…)`, `.step(…)`, `.onChange(…)`, `.reactive(…)`.

## Snapshot schema

**slider** · Name of an integer state field

Accepts one `onChange` action.

### Widget state

```json
{
  "value": 65
}
```

### Detail

```json
{
  "slider": "value",
  "color": "accent",
  "step": 1,
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/slider.js) · [Native fixture](/assets/scenes/slider.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
