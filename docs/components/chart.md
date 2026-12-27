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

Type a dot after `ui.chart(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.height(points)` | Set the height in points (48–1000). |
| `.bind(field)` | Name the state field used by this component. |
| `.options(items)` | Supply the labels or configuration in display order. |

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
