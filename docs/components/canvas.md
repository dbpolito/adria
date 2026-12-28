---
title: canvas
---
# canvas

Compose static geometry with percentage coordinates. The origin is top left.

<iframe title="Interactive canvas playground" src="../../assets/live/preview.html?canvas" loading="lazy" style="display:block;width:100%;height:614px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/canvas.js
```

## Modifiers

Type a dot after `ui.canvas(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |

## Snapshot schema

**canvas** · Nonempty array of line and circle nodes

### Detail

```json
{
  "canvas": [
    {
      "line": [
        20,
        80,
        80,
        20
      ],
      "color": "mint"
    },
    {
      "circle": [
        50,
        50,
        24
      ],
      "color": "lilac"
    }
  ]
}
```

[Page source](/assets/pages/canvas.js) · [Native fixture](/assets/scenes/canvas.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Graphics and all components](index.md)
