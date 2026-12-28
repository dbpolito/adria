---
title: code
---
# code

Render monospaced source. Braces remain literal. `.copyable()` adds a Copy button. Above 2,048 UTF-8 bytes the preview ends with an ellipsis and Copy all copies the complete value.

<iframe title="Interactive code playground" src="../../assets/live/preview.html?code" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/code.js
```

## Modifiers

Type a dot after `ui.code(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.size(size)` | Choose small, body, title or display. |
| `.align(position)` | Choose start, center or end. |
| `.copyable(boolean = true)` | Copy the complete literal text on click. Show a shortened preview above 2048 UTF-8 bytes; maximum 32768 bytes. |

## Snapshot schema

**code** · Literal string ≤2,048 bytes, or ≤32,768 with `.copyable()`

### Detail

```json
{
  "code": "const total = hours * rate",
  "copyable": true
}
```

[Page source](/assets/pages/code.js) · [Native fixture](/assets/scenes/code.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
