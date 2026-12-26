---
title: card
---
# card

Put related values on a surface. Adjust spacing and corners with `.pad(12).radius(8)`.

<iframe title="Interactive card playground" src="../../assets/live/preview.html?card" loading="lazy" style="display:block;width:100%;height:640px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/card.js
```

Adria loads [card.state.json](/assets/pages/card.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.card(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.gap(…)`, `.pad(…)`, `.radius(…)`.

## Snapshot schema

**card** · Nonempty array of nodes

### Widget state

```json
{
  "name": "Meridian"
}
```

### Detail

```json
{
  "card": [
    {
      "input": "name"
    },
    {
      "button": "Save",
      "variant": "primary",
      "onClick": {
        "toast": "Saved"
      },
      "required": [
        "name"
      ]
    }
  ],
  "label": "Workspace"
}
```

[Page source](/assets/pages/card.js) · [Native fixture](/assets/scenes/card.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
