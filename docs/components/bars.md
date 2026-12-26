---
title: bars
---
# bars

Compare individual values. Drag to select a zero-based index via numeric `bind`.

<iframe title="Interactive bars playground" src="../../assets/live/preview.html?bars" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/bars.js
```

## Modifiers

Type a dot after `ui.bars(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`, `.bind(…)`.

## Snapshot schema

**bars** · 2–64 unsigned integer samples or templates resolving to unsigned integers

### Detail

```json
{
  "bars": [
    8,
    15,
    11,
    23,
    16,
    32,
    28,
    40
  ],
  "color": "blue"
}
```

[Page source](/assets/pages/bars.js) · [Native fixture](/assets/scenes/bars.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
