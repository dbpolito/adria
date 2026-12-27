export default function SeedProjects() {
  return {
    columns: [
      {"id": "backlog", "name": "Backlog"},
      {"id": "doing", "name": "In progress"},
      {"id": "done", "name": "Completed"}
    ],
    tasks: [
      {"id": "keyboard", "name": "Keyboard navigation", "description": "Add shortcuts for the board", "column": "backlog"},
      {"id": "reports", "name": "Usage reports", "description": "Summarize weekly activity", "column": "backlog"},
      {"id": "import", "name": "Import contacts", "description": "Map CSV fields", "column": "doing"},
      {"id": "templates", "name": "Project templates", "description": "Save a reusable workflow", "column": "doing"},
      {"id": "roles", "name": "Account roles", "description": "Separate editors and viewers", "column": "done"},
      {"id": "billing", "name": "Billing history", "description": "Download past invoices", "column": "done"}
    ],
  }
}
