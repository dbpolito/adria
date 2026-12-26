---
title: histogram
---
# histogram

Supply precomputed bin counts. Numeric `bind` selects a bin index.

<iframe title="Interactive histogram playground" src="../../assets/live/preview.html?histogram" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/histogram.js
```

## Modifiers

Type a dot after `ui.histogram(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`, `.bind(…)`.

## Snapshot schema

**histogram** · 2–64 unsigned integer samples or templates resolving to unsigned integers

### Detail

```json
{
  "histogram": [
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

[Page source](/assets/pages/histogram.js) · [Native fixture](/assets/scenes/histogram.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
