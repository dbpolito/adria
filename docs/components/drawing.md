---
title: drawing
---
# drawing

Drag to sketch. Store coordinate pairs as comma-separated text. Start empty or use a clear action to reset.

<iframe title="Interactive drawing playground" src="../../assets/live/preview.html?drawing" loading="lazy" style="display:block;width:100%;height:614px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/drawing.js
```

Adria loads [drawing.state.json](/assets/pages/drawing.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.drawing(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`.

## Snapshot schema

**drawing** · Name of a string state field

### Widget state

```json
{
  "points": "10,70,25,40,40,62,55,15,70,50,90,25"
}
```

### Detail

```json
{
  "drawing": "points",
  "color": "mint"
}
```

[Page source](/assets/pages/drawing.js) · [Native fixture](/assets/scenes/drawing.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Graphics and all components](index.md)
