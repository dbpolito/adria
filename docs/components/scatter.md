---
title: scatter
---
# scatter

Each [x,y] pair places a point. Drag to inspect with numeric `bind`.

<iframe title="Interactive scatter playground" src="../../assets/live/preview.html?scatter" loading="lazy" style="display:block;width:100%;height:654px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/scatter.js
```

Adria loads [scatter.state.json](/assets/pages/scatter.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.scatter(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.height(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**scatter** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "scatter": [
    [
      10,
      30
    ],
    [
      25,
      15
    ],
    [
      32,
      40
    ],
    [
      48,
      28
    ]
  ],
  "bind": "sample"
}
```

[Page source](/assets/pages/scatter.js) · [Native fixture](/assets/scenes/scatter.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
