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

## Modifiers

Type a dot after `ui.drawing(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.height(points)` | Set the height in points (48–1000). |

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
