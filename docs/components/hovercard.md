---
title: hoverCard
---
# hoverCard

This shortcut shows a label with an info icon. Hover to open the popover, then move into it to use its controls. Click or tap the label to pin it. Escape dismisses it. For a custom trigger, use `.onHover(ui.popover(content))` as in [badge](badge.md).

<iframe title="Interactive hoverCard playground" src="../../assets/live/preview.html?hovercard" loading="lazy" style="display:block;width:100%;height:590px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/hovercard.js
```

## Modifiers

Type a dot after `ui.hoverCard(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.height(points)` | Set the height in points (48–1000). |
| `.gap(points)` | Space between children, from 0 to 40. |

## Snapshot schema

**hoverCard** · Nonempty array of nodes; `label` names the trigger

### Detail

```json
{
  "hoverCard": [
    {
      "text": "Review the draft"
    },
    {
      "button": "Save",
      "variant": "primary",
      "onClick": {
        "toast": "Saved"
      }
    }
  ],
  "label": "Review draft",
  "height": 104
}
```

[Page source](/assets/pages/hovercard.js) · [Native fixture](/assets/scenes/hovercard.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
