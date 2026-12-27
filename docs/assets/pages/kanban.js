export default function Kanban({ ui, state }) {
  return ui.kanban("tasks").bind("columns")
}

export const defaults = {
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
