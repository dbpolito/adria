---
title: combo
---
# combo

Type to filter, then select a result to replace the query.

<iframe title="Interactive combo playground" src="../../assets/live/preview.html?combo" loading="lazy" style="display:block;width:100%;height:552px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/combo.js
```

Adria loads [combo.state.json](/assets/pages/combo.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.combo(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.options(…)`, `.hint(…)`.

## Snapshot schema

**combo** · Name of a string state field. Required `options`: 1–20 strings.

### Widget state

```json
{
  "value": ""
}
```

### Detail

```json
{
  "combo": "value",
  "options": [
    "Design",
    "Engineering",
    "Research"
  ]
}
```

[Page source](/assets/pages/combo.js) · [Native fixture](/assets/scenes/combo.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Fields and choices and all components](index.md)
