---
title: multiLine
---
# multiLine

One row per line. Columns are successive samples. Drag to inspect with numeric `bind`. `options` supplies legend labels.

<iframe title="Interactive multiLine playground" src="../../assets/live/preview.html?multiline" loading="lazy" style="display:block;width:100%;height:632px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/multiline.js
```

Adria loads [multiline.state.json](/assets/pages/multiline.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.multiLine(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.height(…)`, `.bind(…)`, `.options(…)`.

## Snapshot schema

**multiLine** · Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000

### Widget state

```json
{
  "sample": 0
}
```

### Detail

```json
{
  "multiLine": [
    [
      12,
      32,
      20,
      45,
      38
    ],
    [
      28,
      18,
      40,
      26,
      50
    ]
  ],
  "bind": "sample",
  "options": [
    "Studio",
    "Pro"
  ]
}
```

[Page source](/assets/pages/multiline.js) · [Native fixture](/assets/scenes/multiline.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
