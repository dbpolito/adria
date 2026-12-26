---
title: chart
---
# chart

Trace the trend in sample order. Set `bind` to inspect samples by hovering or dragging.

<iframe title="Interactive chart playground" src="../../assets/live/preview.html?chart" loading="lazy" style="display:block;width:100%;height:598px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/chart.js
```

Adria loads [chart.state.json](/assets/pages/chart.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.chart(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**chart** · 2–64 unsigned integer samples or templates resolving to unsigned integers

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "chart": [
    8,
    15,
    11,
    23,
    16,
    32,
    28,
    40
  ],
  "bind": "sample",
  "height": 180,
  "options": [
    "Visitors"
  ]
}
```

[Page source](/assets/pages/chart.js) · [Native fixture](/assets/scenes/chart.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
