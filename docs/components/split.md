---
title: split
---
# split

Drag the divider to set the left pane percentage (20–80). With a zero binding, `.sidebarWidth(280)` sets the initial width. Below `breakpoint` panes stack unless `.mobile("pane")` selects a single pane. See `ui.masterDetail` for navigation.

<iframe title="Interactive split playground" src="../../assets/live/preview.html?split" loading="lazy" style="display:block;width:100%;height:594px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/split.js
```

## Modifiers

Type a dot after `ui.split(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.bind(field)` | Name the state field used by this component. |
| `.breakpoint(points)` | Switch to the narrow layout below this width (200–1800). |
| `.height(points)` | Set the height in points (48–1000). |
| `.fillHeight(reserved = 180)` | Use window height minus reserved points (0–4096), at least 48. Overrides height. Scroll a column or sticky body independently. On split this sizes only the divider. |
| `.sidebarWidth(points)` | Initial left pane width (120–900 points) while the split binding is 0. Dragging stores a percentage, clamped to 20–80. |
| `.mobile(pane)` | Use a separate numeric state binding below the split breakpoint. Zero displays the list. Set to 1 on selection to show detail with a Back button that resets it to zero. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |

## Snapshot schema

**split** · Two nodes and numeric `bind`

### Widget state

```json
{
  "ratio": 0
}
```

### Detail

```json
{
  "split": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "bind": "ratio",
  "sidebarWidth": 280
}
```

[Page source](/assets/pages/split.js) · [Native fixture](/assets/scenes/split.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
