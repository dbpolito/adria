---
title: sidebar
---
# sidebar

Select a side item to display its child. Indices start at zero. Below `breakpoint` the choices move above the content.

<iframe title="Interactive sidebar playground" src="../../assets/live/preview.html?sidebar" loading="lazy" style="display:block;width:100%;height:499px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/sidebar.js
```

## Modifiers

Type a dot after `ui.sidebar(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.bind(field)` | Name the state field used by this component. |
| `.options(items)` | Supply the labels or configuration in display order. |
| `.icons(names)` | Provide a Lucide icon per tab, e.g. `["lucide:house", "lucide:settings"]`. Use an empty string to omit an icon. |
| `.badges(labels)` | Provide a short badge per tab. Use an empty string to omit a badge. |
| `.breakpoint(points)` | Switch to the narrow layout below this width (200–1800). |

## Snapshot schema

**sidebar** · 1–20 child views, matching `options` labels and numeric `bind`

### Widget state

```json
{
  "tab": 0
}
```

### Detail

```json
{
  "sidebar": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "bind": "tab",
  "options": [
    "Overview",
    "Updates"
  ]
}
```

[Page source](/assets/pages/sidebar.js) · [Native fixture](/assets/scenes/sidebar.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
