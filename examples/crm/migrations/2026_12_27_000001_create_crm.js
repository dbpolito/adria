export default function CreateCRM({ schema }) {
  schema.create("companies", table => {
    table.string("id")
    table.string("name").unique()
    table.integer("amount")
    table.string("stage")
  })
  schema.create("contacts", table => {
    table.string("id")
    table.string("company").references("companies")
    table.string("name")
    table.string("email")
  })
}
