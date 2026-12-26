---
title: virtualList
---
# virtualList

Scroll through a window of `limit` rows. All records are local.

<iframe title="Interactive virtualList playground" src="../../assets/live/preview.html?virtuallist" loading="lazy" style="display:block;width:100%;height:732px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/virtuallist.js
```

Adria loads [virtuallist.state.json](/assets/pages/virtuallist.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.virtualList(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.page(…)`, `.limit(…)`.

## Snapshot schema

**virtualList** · 1–1,000 strings and `page` naming a string offset

### Widget state

```json
{
  "offset": "0"
}
```

### Detail

```json
{
  "virtualList": [
    "Record 1",
    "Record 2",
    "Record 3",
    "Record 4",
    "Record 5",
    "Record 6",
    "Record 7",
    "Record 8",
    "Record 9",
    "Record 10",
    "Record 11",
    "Record 12"
  ],
  "page": "offset",
  "limit": 4
}
```

[Page source](/assets/pages/virtuallist.js) · [Native fixture](/assets/scenes/virtuallist.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
