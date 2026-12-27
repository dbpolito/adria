---
title: command
---
# command

Filter by typing. Clicking a match writes its zero-based index to the numeric binding.

<iframe title="Interactive command playground" src="../../assets/live/preview.html?command" loading="lazy" style="display:block;width:100%;height:552px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/command.js
```

Adria loads [command.state.json](/assets/pages/command.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.command(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use a theme color such as accent, muted or mint, or a #RRGGBB value. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.description(text)` | Show help below the control. Supports {field} templates. |
| `.error(message)` | Replace the description with inline feedback. An empty string restores help. Validate separately. |
| `.options(items)` | Supply the labels or configuration in display order. |
| `.hint(text)` | Placeholder for an empty value. |
| `.bind(field)` | Name the state field used by this component. |

## Snapshot schema

**command** · Name of a string state field. Required `options`: 1–20 strings. Numeric `bind` required.

### Widget state

```json
{
  "value": "",
  "index": 0
}
```

### Detail

```json
{
  "command": "value",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ],
  "bind": "index"
}
```

[Page source](/assets/pages/command.js) · [Native fixture](/assets/scenes/command.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
