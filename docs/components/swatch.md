---
title: swatch
---
# swatch

Preview a semantic color name. Pair with a colorPicker via a template.

<iframe title="Interactive swatch playground" src="../../assets/live/preview.html?swatch" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/swatch.js
```

## Modifiers

Type a dot after `ui.swatch(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.label(…)`, `.pad(…)`, `.radius(…)`.

## Snapshot schema

**swatch** · String with optional state templates

### Detail

```json
{
  "swatch": "mint"
}
```

[Page source](/assets/pages/swatch.js) · [Native fixture](/assets/scenes/swatch.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
