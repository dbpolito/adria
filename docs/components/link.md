---
title: link
---
# link

Open another widget on the canvas. Escape returns to the previous page.

<iframe title="Interactive link playground" src="../../assets/live/preview.html?link" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/link.js docs/assets/pages/report.js
```

## Modifiers

Type a dot after `ui.link(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.bind(id)` | Open the widget with this ID. |
| `.align(position)` | Choose start, center or end. |

## Snapshot schema

**link** · Text and required `bind`: destination widget ID

### Detail

```json
{
  "link": "View report",
  "bind": "report",
  "color": "accent"
}
```

[Page source](/assets/pages/link.js) · [Native fixture](/assets/scenes/link.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
