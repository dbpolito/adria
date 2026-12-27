export default function CreatePlanner({ schema, db }) {
  schema.create("lanes", table => {
    table.bind()
    table.string("id")
    table.string("name")
  })
  schema.create("tasks", table => {
    table.bind()
    table.string("id")
    table.string("name")
    table.string("description")
    table.string("column").references("lanes")
  })
  db.table("lanes").insert([
    {"id": "todo", "name": "To do"},
    {"id": "doing", "name": "In progress"},
    {"id": "done", "name": "Done"}
  ])
  db.table("tasks").insert([
    {"id": "task1", "name": "Launch email", "description": "Write the announcement", "column": "todo"},
    {"id": "task2", "name": "Help center", "description": "Review the FAQ", "column": "todo"},
    {"id": "task3", "name": "Checkout", "description": "Test the trial flow", "column": "doing"},
    {"id": "task4", "name": "Pricing", "description": "Publish plans", "column": "done"}
  ])
}
