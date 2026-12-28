---
title: circle
---
# circle

Only valid inside canvas. All coordinates are percentages from 0 to 100.

<iframe title="Interactive circle playground" src="../../assets/live/preview.html?circle" loading="lazy" style="display:block;width:100%;height:614px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/circle.js
```

## Modifiers

Type a dot after `ui.circle(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |

## Snapshot schema

**circle** · [cx,cy,radius], radius >0 and ≤50

### Detail

```json
{
  "canvas": [
    {
      "circle": [
        50,
        50,
        24
      ],
      "color": "lilac"
    }
  ]
}
```

[Page source](/assets/pages/circle.js) · [Native fixture](/assets/scenes/circle.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Graphics and all components](index.md)
