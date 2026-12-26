---
title: space
---
# space

Insert flexible space. It can collapse when the parent hugs its content.

<iframe title="Interactive space playground" src="../../assets/live/preview.html?space" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/space.js
```

## Modifiers

Type a dot after `ui.space(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`.

## Snapshot schema

**space** · Literal `true`

### Detail

```json
{
  "column": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "space": true
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ]
}
```

[Page source](/assets/pages/space.js) · [Native fixture](/assets/scenes/space.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
