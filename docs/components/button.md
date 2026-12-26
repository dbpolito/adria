---
title: button
---
# button

Register a callback with `.onClick(save)`. Choose `.variant("primary")` for the main action, `"outline"` for a standard button, `"ghost"` for toolbar controls or `"subtle"` for quieter actions. `.required(["name"])` checks state first, then `.confirm("Save?")` prompts. Numeric `disabled` and `loading` fields prevent clicks when positive.

<iframe title="Interactive button playground" src="../../assets/live/preview.html?button" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/button.js
```

Adria loads [button.state.json](/assets/pages/button.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.button(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.variant(…)`, `.required(…)`, `.confirm(…)`, `.disabled(…)`, `.loading(…)`, `.onClick(…)`, `.size(…)`.

## Snapshot schema

**button** · String with optional state templates. Required `onClick`: action or 1–12 actions.

### Widget state

```json
{
  "clicks": 0
}
```

### Detail

```json
{
  "button": "Clicks: 0",
  "key": "count",
  "variant": "primary",
  "onClick": {
    "script": "onClick:count"
  }
}
```

[Page source](/assets/pages/button.js) · [Native fixture](/assets/scenes/button.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Actions and navigation and all components](index.md)
