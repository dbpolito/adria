---
title: section
---
# section

Group related content under a heading with `.label("Workspace")`.

<iframe title="Interactive section playground" src="../../assets/live/preview.html?section" loading="lazy" style="display:block;width:100%;height:480px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/section.js
```

## Modifiers

Type a dot after `ui.section(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.gap(…)`.

## Snapshot schema

**section** · Nonempty array of nodes

### Detail

```json
{
  "section": [
    {
      "text": "Product",
      "size": "title"
    },
    {
      "text": "Release notes",
      "color": "muted"
    }
  ],
  "label": "Workspace"
}
```

[Page source](/assets/pages/section.js) · [Native fixture](/assets/scenes/section.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
