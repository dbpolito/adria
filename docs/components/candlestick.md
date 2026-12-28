---
title: candlestick
---
# candlestick

Use exactly [open,high,low,close] per interval. Drag to inspect with numeric `bind`.

<iframe title="Interactive candlestick playground" src="../../assets/live/preview.html?candlestick" loading="lazy" style="display:block;width:100%;height:632px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/candlestick.js
```

## Modifiers

Type a dot after `ui.candlestick(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.height(points)` | Set the height in points (48–1000). |
| `.bind(field)` | Name the state field used by this component. |
| `.options(items)` | Supply the labels or configuration in display order. |

## Snapshot schema

**candlestick** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "candlestick": [
    [
      10,
      28,
      6,
      20
    ],
    [
      20,
      36,
      10,
      14
    ],
    [
      14,
      40,
      12,
      36
    ]
  ],
  "bind": "sample"
}
```

[Page source](/assets/pages/candlestick.js) · [Native fixture](/assets/scenes/candlestick.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
