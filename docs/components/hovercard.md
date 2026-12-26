---
title: hoverCard
---
# hoverCard

Hover over the label, then move into the card to use its controls. Click or tap the label to keep the panel open. Escape dismisses it.

<iframe title="Interactive hoverCard playground" src="../../assets/live/preview.html?hovercard" loading="lazy" style="display:block;width:100%;height:568px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/hovercard.js
```

## Modifiers

Type a dot after `ui.hoverCard(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`, `.label(…)`, `.height(…)`, `.gap(…)`.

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
  "label": "Review draft"
}
```

[Page source](/assets/pages/hovercard.js) · [Native fixture](/assets/scenes/hovercard.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
