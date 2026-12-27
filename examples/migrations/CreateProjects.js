export default function CreateProjects({ schema }) {
  schema.create("columns", table => {
    table.bind()
    table.string("id")
    table.string("name")
  })
  schema.create("tasks", table => {
    table.bind()
    table.string("id")
    table.string("name")
    table.string("description")
    table.string("column").references("columns")
  })
}
