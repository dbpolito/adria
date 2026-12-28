---
title: dropdown
---
# dropdown

Open the menu and choose an action. Escape dismisses the menu. Use [select](select.md) when the choice should remain visible as a selected value.

<iframe title="Interactive dropdown playground" src="../../assets/live/preview.html?dropdown" loading="lazy" style="display:block;width:100%;height:640px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/dropdown.js
```

## Modifiers

Type a dot after `ui.dropdown(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.variant(style)` | Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color. |
| `.size(size)` | Choose sm, md or lg. Use small for a content-sized trigger. |
| `.icon(name)` | Leading [Lucide](https://lucide.dev/icons/) icon, e.g. `"lucide:plus"` or `"lucide:save"`. |
| `.trailingIcon(name)` | Icon after the label, e.g. `"lucide:arrow-right"`. |
| `.disabled(field)` | Block clicks when this numeric field is positive. |
| `.loading(field)` | Show Working… and block clicks when this numeric field is positive. |

## Snapshot schema

**dropdown** · Buttons, nested dropdowns and optional dividers. Give the trigger a `label`. Use `.shortcut("d")` on a button for a menu shortcut, and `ui.divider(true).label("Tools")` to name a section.

### Detail

```json
{
  "dropdown": [
    {
      "button": "Duplicate",
      "onClick": {
        "toast": "Draft duplicated"
      }
    },
    {
      "button": "Archive",
      "onClick": {
        "toast": "Draft archived"
      }
    }
  ],
  "label": "Draft actions"
}
```

[Page source](/assets/pages/dropdown.js) · [Native fixture](/assets/scenes/dropdown.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
