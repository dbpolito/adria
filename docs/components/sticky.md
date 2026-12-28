---
title: sticky
---
# sticky

Keep the header and optional footer visible around a scrollable body. Adjust `height` for the scroll area.

<iframe title="Interactive sticky playground" src="../../assets/live/preview.html?sticky" loading="lazy" style="display:block;width:100%;height:755px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/sticky.js
```

## Modifiers

Type a dot after `ui.sticky(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.height(points)` | Set the height in points (48–1000). |
| `.fillHeight(reserved = 180)` | Use window height minus reserved points (0–4096), at least 48. Overrides height. Scroll a column or sticky body independently. On split this sizes only the divider. |

## Snapshot schema

**sticky** · Header, body and optional footer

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
