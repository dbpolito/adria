---
title: keyValue
---
# keyValue

Display named properties and values.

<iframe title="Interactive keyValue playground" src="../../assets/live/preview.html?keyvalue" loading="lazy" style="display:block;width:100%;height:474px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/keyvalue.js
```

## Modifiers

Type a dot after `ui.keyValue(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`.

## Snapshot schema

**keyValue** · Array of 1–101 string pairs

### Detail

```json
{
  "keyValue": [
    [
      "Owner",
      "Ana"
    ],
    [
      "Status",
      "Active"
    ]
  ]
}
```

[Page source](/assets/pages/keyvalue.js) · [Native fixture](/assets/scenes/keyvalue.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
