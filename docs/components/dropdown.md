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
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.variant(style)` | Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color. |
| `.size(size)` | Use small for a compact trigger or omit for the default size. |
| `.disabled(field)` | Block clicks when this numeric field is positive. |
| `.loading(field)` | Show Working… and block clicks when this numeric field is positive. |

## Snapshot schema

**dropdown** · Nonempty array of buttons and a trigger `label`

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
