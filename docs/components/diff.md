---
title: diff
---
# diff

Prefix removed lines with - and added lines with + to color the changes.

<iframe title="Interactive diff playground" src="../../assets/live/preview.html?diff" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/diff.js
```

## Modifiers

Type a dot after `ui.diff(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`.

## Snapshot schema

**diff** · Array of 1–101 string pairs

### Detail

```json
{
  "diff": [
    [
      "-",
      "Old title"
    ],
    [
      "+",
      "New title"
    ]
  ]
}
```

[Page source](/assets/pages/diff.js) · [Native fixture](/assets/scenes/diff.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
