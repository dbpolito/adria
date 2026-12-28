---
title: popover
---
# popover

Open custom content beside the trigger. Escape or a click outside closes it. [Dropdown](dropdown.md) and [select](select.md) share this positioning and dismissal behavior.

<iframe title="Interactive popover playground" src="../../assets/live/preview.html?popover" loading="lazy" style="display:block;width:100%;height:796px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/popover.js
```

## Modifiers

Type a dot after `ui.popover(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.height(points)` | Set the height in points (48–1000). |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.variant(style)` | Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.icon(name)` | Leading [Lucide](https://lucide.dev/icons/) icon, e.g. `"lucide:plus"` or `"lucide:save"`. |
| `.trailingIcon(name)` | Icon after the label, e.g. `"lucide:arrow-right"`. |

## Snapshot schema

**popover** · Nonempty array of nodes; `label` names the trigger

### Widget state

```json
{
  "reportName": "December sales"
}
```

### Detail

```json
{
  "popover": [
    {
      "text": "Rename report",
      "size": "title"
    },
    {
      "input": "reportName",
      "hint": "Report name"
    },
    {
      "button": "Save",
      "variant": "primary",
      "onClick": {
        "toast": "Saved"
      }
    }
  ],
  "label": "Report options",
  "height": 160
}
```

[Page source](/assets/pages/popover.js) · [Native fixture](/assets/scenes/popover.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
