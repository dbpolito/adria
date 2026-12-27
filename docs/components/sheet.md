---
title: sheet
---
# sheet

Edit cells stored in row order separated by pipes. `limit` sets initial rows. Up to 96 cells share 1,024 bytes. Use actions for calculations.

<iframe title="Interactive sheet playground" src="../../assets/live/preview.html?sheet" loading="lazy" style="display:block;width:100%;height:526px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/sheet.js
```

Adria loads [sheet.state.json](/assets/pages/sheet.state.json) alongside the script. Keep both files in the same directory.

## Modifiers

Type a dot after `ui.sheet(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable name for focus and callbacks across renders. Keep it unique among siblings. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.options(items)` | Supply the labels or configuration in display order. |
| `.columns(count)` | Use 1–6 columns. |
| `.limit(rows)` | Show up to 1–24 rows at a time. |

## Snapshot schema

**sheet** · Name of a string state field. Required `options`: 1–6 column headings. `columns`: 2–6.

### Widget state

```json
{
  "cells": "Paper|2|15|Ink|1|34"
}
```

### Detail

```json
{
  "sheet": "cells",
  "options": [
    "Item",
    "Units",
    "Cost"
  ],
  "columns": 3,
  "limit": 2
}
```

[Page source](/assets/pages/sheet.js) · [Native fixture](/assets/scenes/sheet.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
