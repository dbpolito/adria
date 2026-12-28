---
title: section
---
# section

Group related content under a heading with `.label("Workspace")`.

<iframe title="Interactive section playground" src="../../assets/live/preview.html?section" loading="lazy" style="display:block;width:100%;height:480px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/section.js
```

## Modifiers

Type a dot after `ui.section(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.onClick(callback)` | Run an action on click. Return ui.dialog(…) to show temporary details. |

## Snapshot schema

**section** · Nonempty array of nodes

### Detail

```json
{
  "section": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "label": "Workspace"
}
```

[Page source](/assets/pages/section.js) · [Native fixture](/assets/scenes/section.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
