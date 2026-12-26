---
title: rings
---
# rings

Display concentric fills. Bind through a template without a percent sign.

<iframe title="Interactive rings playground" src="../../assets/live/preview.html?rings" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/rings.js
```

Adria loads [rings.state.json](/assets/pages/rings.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.rings(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**rings** · 1–5 percentage strings

### Widget state

```json
{
  "used": 72
}
```

### Detail

```json
{
  "rings": [
    "{used}",
    "50",
    "30"
  ],
  "color": "mint"
}
```

[Page source](/assets/pages/rings.js) · [Native fixture](/assets/scenes/rings.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
