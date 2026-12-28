---
title: delta
---
# delta

A leading minus sign turns the value pink. Other changes use mint.

<iframe title="Interactive delta playground" src="../../assets/live/preview.html?delta" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/delta.js
```

## Modifiers

Type a dot after `ui.delta(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.pad(points)` | Inside spacing, from 0 to 64. |
| `.radius(points)` | Corner radius, from 0 to 60. |

## Snapshot schema

**delta** · String with optional state templates

### Detail

```json
{
  "delta": "-8.2%",
  "label": "Revenue"
}
```

[Page source](/assets/pages/delta.js) · [Native fixture](/assets/scenes/delta.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
