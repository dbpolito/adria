---
title: divider
---
# divider

Separate adjacent groups with a one-point rule.

<iframe title="Interactive divider playground" src="../../assets/live/preview.html?divider" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/divider.js
```

## Modifiers

Type a dot after `ui.divider(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**divider** · Literal `true`

### Detail

```json
{
  "column": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "divider": true
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ]
}
```

[Page source](/assets/pages/divider.js) · [Native fixture](/assets/scenes/divider.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
