---
title: table
---
# table

Click a header to sort or a row to inspect. `bind` stores the one-based source position. Click the active row again to clear it (`0`) without changing checked rows. Numeric `page` and `sort` start at zero. `limit` sets page size. String bindings: `filter` for a query, `selection` for checked IDs, `visible` for zero-based column indices, `widths` for comma-separated weights (40–300). `expanded` needs one string per record and `bind`. `.editable(true)` enables editing cells containing a single string binding. `.rowActions(controls)` adds a final Actions column. Supply one button, icon button, dropdown or button group per record in source order.

<iframe title="Interactive table playground" src="../../assets/live/preview.html?table" loading="lazy" style="display:block;width:100%;height:878px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

Lucide icons use the same vector paths on desktop and web. The browser uses text glyphs for legacy system symbols.

## Run in Adria

```sh
./adria --page docs/assets/pages/table.js
```

## Modifiers

Type a dot after `ui.table(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.color(name)` | Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB. |
| `.options(items)` | Supply the labels or configuration in display order. |
| `.filter(field)` | Use this text field to filter records. |
| `.sort(field)` | Store the active sort in this numeric field. |
| `.bind(field)` | Name the state field used by this component. |
| `.page(field)` | Bind the current page to a numeric field. |
| `.limit(rows)` | Show up to 1–24 rows at a time. |
| `.breakpoint(points)` | Show each record as a stack of labeled values below this width (200–1800). Sort buttons, row actions, selection and paging keep their source indices. |
| `.selection(field)` | Store comma-separated one-based row IDs. |
| `.visible(field)` | Read zero-based column indexes from this text field. |
| `.widths(field)` | Store comma-separated column weights (40–300). |
| `.editable(boolean)` | Enable inline cell editing. |
| `.expanded(details)` | Provide one detail string per record and bind the selected row. |
| `.columnDefs(definitions)` | One object per column: width (40–300), align, sortable, searchable and optional cells in source order. |
| `.rowActions(controls)` | Add an Actions column with one button, icon button, button group or dropdown per source record. |
| `.onChange(action)` | Run after selecting a row, clearing it by clicking it again (bind becomes 0), or changing a bulk checkbox. |

## Snapshot schema

**table** · 1–101 rectangular string rows, header first, 1–8 columns. Optional `options`: one of text, number, usd, status per column. `.columnDefs()` accepts width, align, sortable, searchable and custom cells per column. See [column definitions](../recipes.md#recipes-and-templates-resource-table-column-definitions) for `ui.tableColumn()` and render callbacks.

Accepts one `onChange` action.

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
  "limit": 2,
  "breakpoint": 460
}
```

[Page source](/assets/pages/table.js) · [Native fixture](/assets/scenes/table.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
