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

Type a dot after `ui.dropdown(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.variant(…)`, `.size(…)`, `.disabled(…)`, `.loading(…)`.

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
