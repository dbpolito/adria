---
title: symbol
---
# symbol

Use a [Lucide](https://lucide.dev/icons/) name such as `lucide:sparkles`. The bundled vectors work offline on desktop and web. Existing system symbols are also supported.

<iframe title="Interactive symbol playground" src="../../assets/live/preview.html?symbol" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

Lucide icons use the same vector paths on desktop and web. The browser uses text glyphs for legacy system symbols.

## Run in Adria

```sh
./adria --page docs/assets/pages/symbol.js
```

## Modifiers

Type a dot after `ui.symbol(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |

## Snapshot schema

**symbol** · Icon name, ≤80 bytes, no slash

### Detail

```json
{
  "symbol": "lucide:sparkles",
  "color": "rose"
}
```

[Page source](/assets/pages/symbol.js) · [Native fixture](/assets/scenes/symbol.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
