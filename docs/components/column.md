---
title: column
---
# column

Lay out children vertically in source order. Pass children directly or as one array: `ui.column(first, second).gap(8)` or `ui.column(children).gap(8)`. Use `.fillHeight(220)` for an independent scrolling pane. Width is capped by the parent outside a horizontal scroll. Containers skip null and false children.

<iframe title="Interactive column playground" src="../../assets/live/preview.html?column" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/column.js
```

## Modifiers

Type a dot after `ui.column(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.width(points)` | Preferred column width, or the default child width in a horizontal scroll (40–1800). |
| `.minWidth(points)` | Lower bound for the column width (40–1800). |
| `.maxWidth(points)` | Upper bound for the column width (40–1800). |
| `.height(points)` | Constrain the column and scroll overflowing children (48–1000). |
| `.fillHeight(reserved = 180)` | Use window height minus reserved points (0–4096), at least 48. Overrides height. Scroll a column or sticky body independently. On split this sizes only the divider. |
| `.onClick(callback)` | Run an action on click. Return ui.dialog(…) to show temporary details. |

## Snapshot schema

**column** · Nonempty array of nodes

### Detail

```json
{
  "column": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "gap": 10
}
```

[Page source](/assets/pages/column.js) · [Native fixture](/assets/scenes/column.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
