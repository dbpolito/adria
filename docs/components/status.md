---
title: status
---
# status

Display a status supplied by state. Choose a semantic color.

<iframe title="Interactive status playground" src="../../assets/live/preview.html?status" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/status.js
```

## Modifiers

Type a dot after `ui.status(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**status** · String with optional state templates

### Detail

```json
{
  "status": "Operational",
  "color": "mint"
}
```

[Page source](/assets/pages/status.js) · [Native fixture](/assets/scenes/status.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
