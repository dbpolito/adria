---
title: ring
---
# ring

Display a circular fill. Bind through a template without a percent sign.

<iframe title="Interactive ring playground" src="../../assets/live/preview.html?ring" loading="lazy" style="display:block;width:100%;height:618px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/ring.js
```

Adria loads [ring.state.json](/assets/pages/ring.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.ring(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**ring** · Percentage string, 0–100

### Widget state

```json
{
  "used": 72
}
```

### Detail

```json
{
  "ring": "{used}",
  "color": "mint"
}
```

[Page source](/assets/pages/ring.js) · [Native fixture](/assets/scenes/ring.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Charts and all components](index.md)
