---
title: appShell
---
# appShell

Place a narrow leading pane beside the main content. Below `breakpoint` they stack.

<iframe title="Interactive appShell playground" src="../../assets/live/preview.html?appshell" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/appshell.js
```

## Modifiers

Type a dot after `ui.appShell(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.breakpoint(points)` | Switch to the narrow layout below this width (200–1800). |

## Snapshot schema

**appShell** · Exactly two nodes

### Detail

```json
{
  "appShell": [
    {
      "text": "Account",
      "size": "title"
    },
    {
      "text": "Profile and preferences"
    }
  ]
}
```

[Page source](/assets/pages/appshell.js) · [Native fixture](/assets/scenes/appshell.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
