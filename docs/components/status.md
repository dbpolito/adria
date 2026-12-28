---
title: status
---
# status

Display a status supplied by state. Choose a semantic color.

<iframe title="Interactive status playground" src="../../assets/live/preview.html?status" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/status.js
```

## Modifiers

Type a dot after `ui.status(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |

## Snapshot schema

**status** · String with optional state templates

### Detail

```json
{
  "status": "Operational",
  "color": "mint"
}
```

[Page source](/assets/pages/status.js) · [Native fixture](/assets/scenes/status.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
