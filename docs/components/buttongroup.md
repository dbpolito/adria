---
title: buttonGroup
---
# buttonGroup

Join related actions into a compact control. Each child handles its own click. Use [segmented](segmented.md) when one option should stay selected.

<iframe title="Interactive buttonGroup playground" src="../../assets/live/preview.html?buttongroup" loading="lazy" style="display:block;width:100%;height:750px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/buttongroup.js
```

## Modifiers

Type a dot after `ui.buttonGroup(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.align(…)`.

## Snapshot schema

**buttonGroup** · Nonempty array of `button`, `iconButton` or `dropdown` children

### Detail

```json
{
  "buttonGroup": [
    {
      "button": "Save",
      "variant": "primary",
      "onClick": {
        "toast": "Saved"
      }
    },
    {
      "button": "Preview",
      "onClick": {
        "toast": "Preview opened"
      }
    },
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
      "label": "More"
    }
  ]
}
```

[Page source](/assets/pages/buttongroup.js) · [Native fixture](/assets/scenes/buttongroup.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
