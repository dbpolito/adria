---
title: hoverCard
---
# hoverCard

This shortcut shows a label with an info icon. Hover to open the popover, then move into it to use its controls. Click or tap the label to pin it. Escape dismisses it. For a custom trigger, use `.onHover(ui.popover(content))` as in [badge](badge.md).

<iframe title="Interactive hoverCard playground" src="../../assets/live/preview.html?hovercard" loading="lazy" style="display:block;width:100%;height:590px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/hovercard.js
```

## Modifiers

Type a dot after `ui.hoverCard(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.height(…)`, `.gap(…)`.

## Snapshot schema

**hoverCard** · Nonempty array of nodes; `label` names the trigger

### Detail

```json
{
  "hoverCard": [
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
  "label": "Review draft",
  "height": 104
}
```

[Page source](/assets/pages/hovercard.js) · [Native fixture](/assets/scenes/hovercard.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
