---
title: scroll
---
# scroll

Constrain children to a scroll area with `.height(130)`. Previews fall back to a column.

<iframe title="Interactive scroll playground" src="../../assets/live/preview.html?scroll" loading="lazy" style="display:block;width:100%;height:678px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/scroll.js
```

## Modifiers

Type a dot after `ui.scroll(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.gap(…)`, `.height(…)`.

## Snapshot schema

**scroll** · Nonempty array of nodes

### Detail

```json
{
  "scroll": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "height": 130
}
```

[Page source](/assets/pages/scroll.js) · [Native fixture](/assets/scenes/scroll.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
