---
title: workflow
---
# workflow

Choose a step and drag to reposition it. Coordinates are comma-separated x,y percentages. Steps connect in option order.

<iframe title="Interactive workflow playground" src="../../assets/live/preview.html?workflow" loading="lazy" style="display:block;width:100%;height:614px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/workflow.js
```

## Modifiers

Type a dot after `ui.workflow(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.height(points)` | Set the height in points (48–1000). |
| `.options(items)` | Supply the labels or configuration in display order. |
| `.bind(field)` | Name the state field used by this component. |

## Snapshot schema

**workflow** · Name of a string state field, 2–20 `options` labels and numeric `bind`

### Widget state

```json
{
  "points": "15,40,50,70,85,30",
  "index": 0
}
```

### Detail

```json
{
  "workflow": "points",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ],
  "bind": "index"
}
```

[Page source](/assets/pages/workflow.js) · [Native fixture](/assets/scenes/workflow.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Graphics and all components](index.md)
