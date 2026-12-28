---
title: badge
---
# badge

Mark a category with a short tag. Hover or tap this badge to open a popover. You can attach `.onHover(ui.popover(content))` to other components too, or pass a callback to run once on pointer entry.

<iframe title="Interactive badge playground" src="../../assets/live/preview.html?badge" loading="lazy" style="display:block;width:100%;height:646px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/badge.js
```

## Modifiers

Type a dot after `ui.badge(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.icon(name)` | Leading [Lucide](https://lucide.dev/icons/) icon, e.g. `"lucide:plus"` or `"lucide:save"`. |
| `.trailingIcon(name)` | Icon after the label, e.g. `"lucide:arrow-right"`. |
| `.onRemove(callback)` | Render a compact dismiss action with a trailing ×. Remove the record in your handler. |

## Snapshot schema

**badge** · String with optional state templates

### Detail

```json
{
  "badge": "Beta",
  "color": "mint",
  "onHover": {
    "popover": [
      {
        "text": "Early access",
        "weight": "medium"
      },
      {
        "text": "Available to invited teams.",
        "color": "muted"
      }
    ],
    "height": 88
  }
}
```

[Page source](/assets/pages/badge.js) · [Native fixture](/assets/scenes/badge.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
