---
title: badge
---
# badge

Mark a category with a short tag. Hover or tap this badge to open a popover. You can attach `.onHover(ui.popover(content))` to other components too, or pass a callback to run once on pointer entry.

<iframe title="Interactive badge playground" src="../../assets/live/preview.html?badge" loading="lazy" style="display:block;width:100%;height:646px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/badge.js
```

## Modifiers

Type a dot after `ui.badge(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**badge** · String with optional state templates

### Detail

```json
{
  "badge": "Beta",
  "color": "mint",
  "onHover": {
    "popover": [
      {
        "text": "Early access",
        "weight": "medium"
      },
      {
        "text": "Available to invited teams.",
        "color": "muted"
      }
    ],
    "height": 88
  }
}
```

[Page source](/assets/pages/badge.js) · [Native fixture](/assets/scenes/badge.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
