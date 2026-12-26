---
title: area
---
# area

Shade the region under the trend.

<iframe title="Interactive area playground" src="../../assets/live/preview.html?area" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/area.js
```

## Modifiers

Type a dot after `ui.area(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`.

## Snapshot schema

**area** · 2–64 unsigned integer samples or templates resolving to unsigned integers

### Detail

```json
{
  "area": [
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

[Page source](/assets/pages/area.js) · [Native fixture](/assets/scenes/area.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
