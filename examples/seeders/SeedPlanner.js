export default function SeedPlanner() {
  return {
    lanes: [
      {"id": "todo", "name": "To do"},
      {"id": "doing", "name": "In progress"},
      {"id": "done", "name": "Done"}
    ],
    tasks: [
      {"id": "task1", "name": "Launch email", "description": "Write the announcement", "column": "todo"},
      {"id": "task2", "name": "Help center", "description": "Review the FAQ", "column": "todo"},
      {"id": "task3", "name": "Checkout", "description": "Test the trial flow", "column": "doing"},
      {"id": "task4", "name": "Pricing", "description": "Publish plans", "column": "done"}
    ],
  }
}
