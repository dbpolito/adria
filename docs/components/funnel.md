---
title: funnel
---
# funnel

Use [amount,0] for each stage in display order. Drag to inspect with numeric `bind`.

<iframe title="Interactive funnel playground" src="../../assets/live/preview.html?funnel" loading="lazy" style="display:block;width:100%;height:654px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/funnel.js
```

Adria loads [funnel.state.json](/assets/pages/funnel.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.funnel(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.height(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**funnel** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "funnel": [
    [
      85,
      0
    ],
    [
      62,
      0
    ],
    [
      34,
      0
    ],
    [
      12,
      0
    ]
  ],
  "bind": "sample"
}
```

[Page source](/assets/pages/funnel.js) · [Native fixture](/assets/scenes/funnel.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
