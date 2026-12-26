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

Adria loads [transfer.state.json](/assets/pages/transfer.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.transfer(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.label(…)`, `.options(…)`.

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
