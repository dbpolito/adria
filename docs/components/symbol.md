---
title: symbol
---
# symbol

Render a macOS system symbol. Availability depends on the OS.

<iframe title="Interactive symbol playground" src="../../assets/live/preview.html?symbol" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser uses text glyphs for system symbols.

## Run in Adria

```sh
./adria --page docs/assets/pages/symbol.js
```

## Modifiers

Type a dot after `ui.symbol(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**symbol** · SF Symbol name, ≤80 bytes, no slash

### Detail

```json
{
  "symbol": "heart.fill",
  "color": "rose"
}
```

[Page source](/assets/pages/symbol.js) · [Native fixture](/assets/scenes/symbol.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
