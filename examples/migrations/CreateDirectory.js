export default function CreateDirectory({ schema }) {
  schema.create("people", table => {
    table.id()
    table.string("name")
    table.string("plan")
    table.string("status")
  })
}
