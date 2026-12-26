---
title: sticky
---
# sticky

Keep the header visible above a scrollable body. Adjust `height` for the scroll area.

<iframe title="Interactive sticky playground" src="../../assets/live/preview.html?sticky" loading="lazy" style="display:block;width:100%;height:755px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/sticky.js
```

## Modifiers

Type a dot after `ui.sticky(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.gap(…)`, `.height(…)`.

## Snapshot schema

**sticky** · Two nodes: header and body

### Detail

```json
{
  "sticky": [
    {
      "text": "Teams",
      "size": "title"
    },
    {
      "column": [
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
      ]
    }
  ],
  "height": 140
}
```

[Page source](/assets/pages/sticky.js) · [Native fixture](/assets/scenes/sticky.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
