---
title: treemap
---
# treemap

Each [weight,split] defines a two-part strip. Drag to inspect with numeric `bind`.

<iframe title="Interactive treemap playground" src="../../assets/live/preview.html?treemap" loading="lazy" style="display:block;width:100%;height:632px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/treemap.js
```

Adria loads [treemap.state.json](/assets/pages/treemap.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.treemap(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.height(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**treemap** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "treemap": [
    [
      50,
      25
    ],
    [
      30,
      15
    ],
    [
      20,
      8
    ]
  ],
  "bind": "sample"
}
```

[Page source](/assets/pages/treemap.js) · [Native fixture](/assets/scenes/treemap.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
