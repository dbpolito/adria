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

Adria loads [list.state.json](/assets/pages/list.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.list(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.bind(…)`, `.style(…)`.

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
