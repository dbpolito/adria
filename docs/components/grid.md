---
title: grid
---
# grid

Request 1–6 equal columns with `.columns(3)` (default 2) or `.columns({sm:1,md:2,lg:4})` for available widths below 560, from 560 and from 900 points. Include sm. Missing larger counts inherit the previous count. `.minWidth(120)` (40–1,800, default 88) can reduce the count.

<iframe title="Interactive grid playground" src="../../assets/live/preview.html?grid" loading="lazy" style="display:block;width:100%;height:510px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/grid.js
```

## Modifiers

Type a dot after `ui.grid(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.columns(countOrSizes)` | Use 1–6 or {sm:1,md:2,lg:3}. Container thresholds are 560 and 900 points. sm is required; omitted sizes inherit. minWidth can reduce the count. |
| `.minWidth(points)` | Wrap children when each would get less than this width (40–1800). |
| `.align(position)` | Choose start, center or end. |

## Snapshot schema

**grid** · Nonempty array of nodes

### Detail

```json
{
  "grid": [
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
  "columns": {
    "sm": 1,
    "md": 2,
    "lg": 4
  }
}
```

[Page source](/assets/pages/grid.js) · [Native fixture](/assets/scenes/grid.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
