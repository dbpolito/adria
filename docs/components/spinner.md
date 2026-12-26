---
title: spinner
---
# spinner

Indicate work in progress. Update visibility when the work finishes.

<iframe title="Interactive spinner playground" src="../../assets/live/preview.html?spinner" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/spinner.js
```

## Modifiers

Type a dot after `ui.spinner(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**spinner** · String with optional state templates

### Detail

```json
{
  "spinner": "Loading reports",
  "color": "blue"
}
```

[Page source](/assets/pages/spinner.js) · [Native fixture](/assets/scenes/spinner.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
