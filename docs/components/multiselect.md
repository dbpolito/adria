---
title: multiSelect
---
# multiSelect

Toggle individual options. The field stores comma-separated zero-based indices.

<iframe title="Interactive multiSelect playground" src="../../assets/live/preview.html?multiselect" loading="lazy" style="display:block;width:100%;height:494px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/multiselect.js
```

Adria loads [multiselect.state.json](/assets/pages/multiselect.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.multiSelect(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.options(…)`.

## Snapshot schema

**multiSelect** · Name of a string state field. Required `options`: 1–20 strings.

### Widget state

```json
{
  "value": "0,2"
}
```

### Detail

```json
{
  "multiSelect": "value",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ]
}
```

[Page source](/assets/pages/multiselect.js) · [Native fixture](/assets/scenes/multiselect.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
