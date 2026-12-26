---
title: avatar
---
# avatar

Show supplied initials for a person or team.

<iframe title="Interactive avatar playground" src="../../assets/live/preview.html?avatar" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/avatar.js
```

## Modifiers

Type a dot after `ui.avatar(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**avatar** · String with optional state templates

### Detail

```json
{
  "avatar": "AP",
  "color": "mint"
}
```

[Page source](/assets/pages/avatar.js) · [Native fixture](/assets/scenes/avatar.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
