---
title: virtualList
---
# virtualList

Scroll through a window of `limit` strings. For component rows use `ui.virtualList(items, render).itemHeight(80).height(320)` without `.page()`. For large object arrays use `ui.virtualList(items, row => ui.text(row.title)).virtual(["title"]).onItemClick(open).fillHeight()`. This creates a single display template; `open(item, index)` receives the full record and zero-based index. See the layouts guide for draggable rows.

<iframe title="Interactive virtualList playground" src="../../assets/live/preview.html?virtuallist" loading="lazy" style="display:block;width:100%;height:732px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/virtuallist.js
```

## Modifiers

Type a dot after `ui.virtualList(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.page(field)` | Bind the current page to a numeric field. |
| `.limit(rows)` | Show up to 1–24 rows at a time. |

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
