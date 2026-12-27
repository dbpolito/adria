export default function CreateCustomers({ schema }) {
  schema.create("accounts", table => {
    table.id()
    table.string("name").unique()
    table.string("owner")
    table.integer("amount")
    table.string("stage")
  })
}
