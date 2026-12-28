---
title: card
---
# card

Group related content. Choose `.variant("surface")`, `"outline"`, `"plain"` or `"tinted"`. Highlight the current record with `.selected(record.id === state.current)` and update the selection in `.onClick`. Adjust spacing with `.pad(12).radius(8)`. For an empty collection use `ui.emptyState(title, description, ...actions)`. Try creating a project, then removing it.

<iframe title="Interactive card playground" src="../../assets/live/preview.html?card" loading="lazy" style="display:block;width:100%;height:750px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/card.js
```

## Modifiers

Type a dot after `ui.card(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.gap(points)` | Space between children, from 0 to 40. |
| `.pad(points)` | Inside spacing, from 0 to 64. |
| `.radius(points)` | Corner radius, from 0 to 60. |
| `.variant(style)` | Use surface (default), outline, plain or tinted. Use color to choose the tint. |
| `.selected(boolean = true)` | Highlight this card with an accent border and background. Derive the boolean from state; update state in onClick. |
| `.onClick(callback)` | Run an action on click. Return ui.dialog(…) to show temporary details. |

## Snapshot schema

**card** · Nonempty array of nodes

### Widget state

```json
{
  "created": 0
}
```

### Detail

```json
{
  "card": [
    {
      "text": "No projects yet",
      "size": "title",
      "align": "center"
    },
    {
      "text": "Create a project to organize your tasks.",
      "color": "muted",
      "align": "center"
    },
    {
      "buttonGroup": [
        {
          "button": "Create project",
          "variant": "primary",
          "key": "create-project",
          "onClick": {
            "script": "onClick:create-project"
          }
        }
      ],
      "align": "center"
    }
  ],
  "pad": 24,
  "gap": 10
}
```

[Page source](/assets/pages/card.js) · [Native fixture](/assets/scenes/card.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
