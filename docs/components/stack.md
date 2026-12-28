---
title: stack
---
# stack

Overlay children in source order. Later children paint above earlier ones.

<iframe title="Interactive stack playground" src="../../assets/live/preview.html?stack" loading="lazy" style="display:block;width:100%;height:570px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/stack.js
```

## Modifiers

Type a dot after `ui.stack(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |

## Snapshot schema

**stack** · Nonempty array of nodes

### Detail

```json
{
  "stack": [
    {
      "ring": "72",
      "color": "mint"
    },
    {
      "text": "72% complete",
      "size": "small"
    }
  ]
}
```

[Page source](/assets/pages/stack.js) · [Native fixture](/assets/scenes/stack.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Layout and all components](index.md)
