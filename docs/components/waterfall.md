---
title: waterfall
---
# waterfall

Each [gain,loss] adjusts a running total floored at zero. Drag to inspect with numeric `bind`.

<iframe title="Interactive waterfall playground" src="../../assets/live/preview.html?waterfall" loading="lazy" style="display:block;width:100%;height:654px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/waterfall.js
```

Adria loads [waterfall.state.json](/assets/pages/waterfall.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.waterfall(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.height(points)` | Set the height in points (48–1000). |
| `.bind(field)` | Name the state field used by this component. |
| `.options(items)` | Supply the labels or configuration in display order. |

## Snapshot schema

**waterfall** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "waterfall": [
    [
      15,
      0
    ],
    [
      10,
      0
    ],
    [
      0,
      8
    ],
    [
      12,
      0
    ]
  ],
  "bind": "sample"
}
```

[Page source](/assets/pages/waterfall.js) · [Native fixture](/assets/scenes/waterfall.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
