---
title: tooltip
---
# tooltip

Hover over the label to show a floating explanation. Click or tap to keep it open.

<iframe title="Interactive tooltip playground" src="../../assets/live/preview.html?tooltip" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/tooltip.js
```

## Modifiers

Type a dot after `ui.tooltip(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.height(…)`.

## Snapshot schema

**tooltip** · String with optional state templates; `label` names the trigger

### Detail

```json
{
  "tooltip": "Includes archived projects.",
  "label": "Total projects",
  "height": 48
}
```

[Page source](/assets/pages/tooltip.js) · [Native fixture](/assets/scenes/tooltip.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Feedback and all components](index.md)
