---
title: codeEditor
---
# codeEditor

Edit monospaced text. The editor does not run code. Click the native launcher shown here. Apply to update the field.

<iframe title="Interactive codeEditor playground" src="../../assets/live/preview.html?codeeditor" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser accepts text or a filename in place of the macOS panel. Run the page locally for the native experience.

## Run in Adria

```sh
./adria --page docs/assets/pages/codeeditor.js
```

## Modifiers

Type a dot after `ui.codeEditor(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |

## Snapshot schema

**codeEditor** · Name of a string state field

### Widget state

```json
{
  "value": "let total = 42"
}
```

### Detail

```json
{
  "codeEditor": "value"
}
```

[Page source](/assets/pages/codeeditor.js) · [Native fixture](/assets/scenes/codeeditor.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Native panels and all components](index.md)
