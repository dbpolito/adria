export default function CreatePlanner({ schema }) {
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
}
