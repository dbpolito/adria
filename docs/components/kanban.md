---
title: kanban
---
# kanban

Drag headers with `.onColumnMove(({from,to}) => ui.moveItem(state.columns,from,state.columns,to))`. Click a card with `.onCardClick((task, index) => ui.drawer(ui.text(literal(task.description || "No description"))).title(literal(task.name)).secondary("Close"))` or navigate to a linked page. The index is zero-based in the task array. For status updates use `.confirmMove("Update issue?").onCardMove(async ({task, fromColumn, toColumn}) => { if (fromColumn !== toColumn) await updateIssue(task.id, toColumn) })` with your own granted write helper. Extra fields survive moves. Escape or dropping outside cancels. `onChange` runs once after a successful changed drop. Try Manage columns in `./adria --page examples/projects.js`.

<iframe title="Interactive kanban playground" src="../../assets/live/preview.html?kanban" loading="lazy" style="display:block;width:100%;height:788px;border:0;border-radius:12px"></iframe>

Use **Format** to tidy your script. In **State**, edit the initial JSON or watch the live values. **Run** (⌘/Ctrl + Enter) restarts with that JSON. **Reset** restores the original script and state.

## Run in Adria

```sh
./adria --page docs/assets/pages/kanban.js
```

## Modifiers

Type a dot after `ui.kanban(…)` in the editor for suggestions.

| Method | Behavior |
| --- | --- |
| `.key(id)` | Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation. |
| `.show(field)` | Show when the numeric field equals 1, or the value set by equals. |
| `.equals(value)` | Change the value that makes show pass. |
| `.onHover(contentOrAction)` | Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry. |
| `.label(text)` | Visible label. Use {field} to include a state value. |
| `.bind(fieldOrColumns)` | Pair a task field with a column field, or pair query-derived tasks with an array of columns. |
| `.onCardClick(callback)` | Receive (task, index) on a click without dragging. Return ui.dialog(…) or ui.drawer(…) for details or update state and navigate. |
| `.onCardMove(callback)` | Receive {task, fromColumn, toColumn, fromIndex, toIndex} on a changed drop. Column IDs are strings; positions are zero-based within each column. Bound moves commit on success. With array inputs save your own changes. |
| `.confirmMove(message)` | Ask before running onCardMove, onMove or onDrop. Required for tool writes. Cancel leaves the board unchanged. |
| `.onColumnMove(callback)` | Drag headers. Reorder your columns using {id, from, to}, zero-based after removal. |
| `.fillHeight(reserved = 180)` | Use window height minus reserved points (0–4096), at least 48. Overrides height. Scroll a column or sticky body independently. On split this sizes only the divider. |
| `.onChange(action)` | Run after the binding changes. |
| `.reactive(boolean)` | Pass false to skip the automatic page refresh. Explicit handlers still run. |

## Snapshot schema

**kanban** · For query results or filtered data use `ui.kanban(tasks).bind(columns)` with arrays directly. Supply `.onCardMove` to save local overrides by task ID; array inputs are read-only. For automatic local moves use `ui.kanban("tasks").bind("columns")` with state field names. Tasks have `id`, `name`, optional `description` and `column` matching a column ID exactly. Supply one or more columns with `id` and `name`. Use unique nonblank string IDs within each array. External IDs can include spaces, punctuation and Unicode. Scroll to see additional cards and columns.

Accepts one `onChange` action.

### Widget state

```json
{
  "columns": [
    {
      "id": "todo",
      "name": "Backlog"
    },
    {
      "id": "doing",
      "name": "Active"
    },
    {
      "id": "done",
      "name": "Done"
    }
  ],
  "tasks": [
    {
      "id": "keys",
      "name": "Keyboard navigation",
      "description": "Add shortcuts",
      "column": "todo"
    },
    {
      "id": "csv",
      "name": "Import contacts",
      "description": "Map CSV fields",
      "column": "doing"
    },
    {
      "id": "billing",
      "name": "Billing history",
      "description": "Download invoices",
      "column": "done"
    }
  ]
}
```

### Detail

```json
{
  "kanban": "tasks",
  "bind": "columns",
  "onChange": {
    "script": "mount"
  }
}
```

[Page source](/assets/pages/kanban.js) · [Native fixture](/assets/scenes/kanban.json) · [Shared properties](../schema.md) · [Actions](../actions.md) · [Records and all components](index.md)
