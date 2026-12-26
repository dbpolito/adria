---
title: contextMenu
---
# contextMenu

Right-click or click the label to open the panel. Escape dismisses it.

<iframe title="Interactive contextMenu playground" src="../../assets/live/preview.html?contextmenu" loading="lazy" style="display:block;width:100%;height:752px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/contextmenu.js
```

## Modifiers

Type a dot after `ui.contextMenu(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`, `.height(…)`, `.gap(…)`.

## Snapshot schema

**contextMenu** · Nonempty array of nodes; `label` names the trigger

### Detail

```json
{
  "contextMenu": [
    {
      "text": "Review the draft"
    },
    {
      "button": "Save",
      "variant": "primary",
      "onClick": {
        "toast": "Saved"
      }
    }
  ],
  "label": "Review draft"
}
```

[Page source](/assets/pages/contextmenu.js) · [Native fixture](/assets/scenes/contextmenu.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
