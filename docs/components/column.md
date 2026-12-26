---
title: column
---
# column

Lay out children vertically in source order. Pass children directly or as one array: `ui.column(first, second).gap(8)` or `ui.column(children).gap(8)`.

<iframe title="Interactive column playground" src="../../assets/live/preview.html?column" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/column.js
```

## Modifiers

Type a dot after `ui.column(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.gap(…)`.

## Snapshot schema

**column** · Nonempty array of nodes

### Detail

```json
{
  "column": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "gap": 10
}
```

[Page source](/assets/pages/column.js) · [Native fixture](/assets/scenes/column.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
