---
title: contextMenu
---
# contextMenu

Right-click or click the label to open a popover anchored to it. Press Escape or click outside to dismiss.

<iframe title="Interactive contextMenu playground" src="../../assets/live/preview.html?contextmenu" loading="lazy" style="display:block;width:100%;height:774px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/contextmenu.js
```

## Modifiers

Type a dot after `ui.contextMenu(…)` in the editor for suggestions.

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

**contextMenu** · Nonempty array of nodes; `label` names the trigger

### Detail

```json
{
  "contextMenu": [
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
  "height": 108
}
```

[Page source](/assets/pages/contextmenu.js) · [Native fixture](/assets/scenes/contextmenu.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
