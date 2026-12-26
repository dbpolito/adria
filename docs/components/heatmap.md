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

Type a dot after `ui.heatmap(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`, `.columns(…)`.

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
