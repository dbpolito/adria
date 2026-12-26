---
title: bubble
---
# bubble

Use exactly [x,y,size] per bubble. Drag to inspect with numeric `bind`.

<iframe title="Interactive bubble playground" src="../../assets/live/preview.html?bubble" loading="lazy" style="display:block;width:100%;height:654px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/bubble.js
```

Adria loads [bubble.state.json](/assets/pages/bubble.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.bubble(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.height(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**bubble** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "bubble": [
    [
      10,
      30,
      12
    ],
    [
      25,
      15,
      25
    ],
    [
      32,
      40,
      8
    ],
    [
      48,
      28,
      16
    ]
  ],
  "bind": "sample"
}
```

[Page source](/assets/pages/bubble.js) · [Native fixture](/assets/scenes/bubble.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
