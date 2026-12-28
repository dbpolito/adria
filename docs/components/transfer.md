---
title: transfer
---
# transfer

Click to move an item between groups. Selected indices are zero-based and comma-separated.

<iframe title="Interactive transfer playground" src="../../assets/live/preview.html?transfer" loading="lazy" style="display:block;width:100%;height:495px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/transfer.js
```

## Modifiers

Type a dot after `ui.transfer(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.description(text)` | Show help below the control. Supports {field} templates. |
| `.error(message)` | Replace the description with inline feedback. An empty string restores help. Validate separately. |
| `.options(items)` | Supply the labels or configuration in display order. |

## Snapshot schema

**transfer** · Name of a string state field. Required `options`: 1–20 strings.

### Widget state

```json
{
  "value": "1"
}
```

### Detail

```json
{
  "transfer": "value",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ]
}
```

[Page source](/assets/pages/transfer.js) · [Native fixture](/assets/scenes/transfer.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
