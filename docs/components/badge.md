---
title: badge
---
# badge

Mark a category with a short text tag.

<iframe title="Interactive badge playground" src="../../assets/live/preview.html?badge" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/badge.js
```

## Modifiers

Type a dot after `ui.badge(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.color(…)`.

## Snapshot schema

**badge** · String with optional state templates

### Detail

```json
{
  "badge": "Beta",
  "color": "mint"
}
```

[Page source](/assets/pages/badge.js) · [Native fixture](/assets/scenes/badge.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
