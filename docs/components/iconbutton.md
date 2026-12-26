---
title: iconButton
---
# iconButton

Register a callback with `.onClick(save)`. Choose `.variant("primary")` for the main action, `"outline"` for a standard button, `"ghost"` for toolbar controls or `"subtle"` for quieter actions. `.required(["name"])` checks state first, then `.confirm("Save?")` prompts. Numeric `disabled` and `loading` fields prevent clicks when positive.

<iframe title="Interactive iconButton playground" src="../../assets/live/preview.html?iconbutton" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser uses text glyphs for system symbols.

## Run in Adria

```sh
./adria --page docs/assets/pages/iconbutton.js
```

## Modifiers

Type a dot after `ui.iconButton(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.variant(…)`, `.required(…)`, `.confirm(…)`, `.disabled(…)`, `.loading(…)`, `.onClick(…)`.

## Snapshot schema

**iconButton** · SF Symbol name ≤80 bytes without slash. Required `onClick`: action or 1–12 actions.

### Detail

```json
{
  "iconButton": "checkmark",
  "variant": "ghost",
  "onClick": {
    "toast": "Saved"
  }
}
```

[Page source](/assets/pages/iconbutton.js) · [Native fixture](/assets/scenes/iconbutton.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
