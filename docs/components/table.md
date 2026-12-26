---
title: table
---
# table

Click a header to sort or a row to inspect. `bind` stores the original one-based record ID. Numeric `page` and `sort` start at zero. `limit` sets page size. String bindings: `filter` for a query, `selection` for checked IDs, `visible` for zero-based column indices, `widths` for comma-separated weights (40–300). `expanded` needs one string per record and `bind`. `.editable(true)` enables editing cells containing a single string binding.

<iframe title="Interactive table playground" src="../../assets/live/preview.html?table" loading="lazy" style="display:block;width:100%;height:756px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

The browser uses text glyphs for system symbols.

## Run in Adria

```sh
./adria --page docs/assets/pages/table.js
```

Adria loads [table.state.json](/assets/pages/table.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.table(…)` in the editor to see suggestions: `.key(…)`, `.show(…)`, `.equals(…)`, `.onHover(…)`, `.color(…)`, `.options(…)`, `.filter(…)`, `.sort(…)`, `.bind(…)`, `.page(…)`, `.limit(…)`, `.selection(…)`, `.visible(…)`, `.widths(…)`, `.editable(…)`, `.expanded(…)`.

## Snapshot schema

**table** · 1–101 rectangular string rows, header first, 1–8 columns. Optional `options`: one of text, number, usd, status per column.

### Widget state

```json
{
  "row": 1,
  "sort": 0,
  "checked": "1",
  "page": 0
}
```

### Detail

```json
{
  "table": [
    [
      "Account",
      "Revenue",
      "Status"
    ],
    [
      "Pine",
      "4200",
      "Paid"
    ],
    [
      "Halo",
      "280",
      "Pending"
    ],
    [
      "Lotus",
      "120",
      "Paid"
    ]
  ],
  "options": [
    "text",
    "usd",
    "status"
  ],
  "bind": "row",
  "sort": "sort",
  "selection": "checked",
  "page": "page",
  "limit": 2
}
```

[Page source](/assets/pages/table.js) · [Native fixture](/assets/scenes/table.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
