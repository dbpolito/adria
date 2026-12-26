---
title: pie
---
# pie

Compare shares of the total as filled sectors.

<iframe title="Interactive pie playground" src="../../assets/live/preview.html?pie" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/pie.js
```

## Modifiers

Type a dot after `ui.pie(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.height(…)`.

## Snapshot schema

**pie** · 2–64 unsigned integer samples or templates resolving to unsigned integers

### Detail

```json
{
  "pie": [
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

[Page source](/assets/pages/pie.js) · [Native fixture](/assets/scenes/pie.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
