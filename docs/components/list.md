---
title: list
---
# list

Use `.bind("current")` for selectable rows. Add `.style("chips")` for compact choices with the same binding. For read-only lists omit `bind` and choose `bullets`, `numbered` or `logs`.

<iframe title="Interactive list playground" src="../../assets/live/preview.html?list" loading="lazy" style="display:block;width:100%;height:488px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/list.js
```

## Modifiers

Type a dot after `ui.list(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.bind(field)` | Name the state field used by this component. |
| `.style(style)` | Choose bullets, numbered, logs or chips. Chips require a binding. |

## Snapshot schema

**list** · Array of 1–50 strings. Optional numeric `bind` stores a zero-based index.

### Widget state

```json
{
  "current": 1
}
```

### Detail

```json
{
  "list": [
    "Design",
    "Engineering",
    "Research"
  ],
  "bind": "current",
  "style": "chips"
}
```

[Page source](/assets/pages/list.js) · [Native fixture](/assets/scenes/list.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Content and all components](index.md)
