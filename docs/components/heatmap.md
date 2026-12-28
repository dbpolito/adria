---
title: heatmap
---
# heatmap

Map intensity across a grid. Set `columns` from 1 to 6.

<iframe title="Interactive heatmap playground" src="../../assets/live/preview.html?heatmap" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/heatmap.js
```

## Modifiers

Type a dot after `ui.heatmap(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.height(points)` | Set the height in points (48–1000). |
| `.columns(count)` | Use 1–6 columns. |

## Snapshot schema

**heatmap** · 2–64 unsigned integer samples or templates resolving to unsigned integers

### Detail

```json
{
  "heatmap": [
    8,
    15,
    11,
    23,
    16,
    32,
    28,
    40
  ],
  "columns": 4,
  "color": "mint"
}
```

[Page source](/assets/pages/heatmap.js) · [Native fixture](/assets/scenes/heatmap.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
