---
title: scroll
---
# scroll

Constrain children with `.height(130)` or `.fillHeight(180)`. Use `.horizontal().width(260)` for side-by-side panels. Group `ui.sortable(items, render).id(id).group("jobs").onMove(move)` children to drag between independently scrolling lists. For large boards use `.virtual(fields)` on each list and `.onColumnMove(({from,to})=>ui.moveItem(columns,from,columns,to))` on the scroll. See the layouts guide and Planner.

<iframe title="Interactive scroll playground" src="../../assets/live/preview.html?scroll" loading="lazy" style="display:block;width:100%;height:678px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/scroll.js
```

## Modifiers

Type a dot after `ui.scroll(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.height(points)` | Set the height in points (48–1000). |
| `.horizontal()` | Scroll children sideways, keeping their widths. Use .width(points) for the default child width. |
| `.width(points)` | Preferred column width, or the default child width in a horizontal scroll (40–1800). |
| `.fillHeight(reserved = 180)` | Use window height minus reserved points (0–4096), at least 48. Overrides height. Scroll a column or sticky body independently. On split this sizes only the divider. |
| `.onColumnMove(callback)` | Drag headers. Reorder your columns using {id, from, to}, zero-based after removal. |
| `.confirmMove(message)` | Ask before running onCardMove, onMove or onDrop. Required for tool writes. Cancel leaves the board unchanged. |

## Snapshot schema

**scroll** · Nonempty array of nodes

### Detail

```json
{
  "scroll": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    },
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "height": 130
}
```

[Page source](/assets/pages/scroll.js) · [Native fixture](/assets/scenes/scroll.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
