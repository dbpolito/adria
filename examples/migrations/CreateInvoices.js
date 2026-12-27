export default function CreateInvoices({ schema }) {
  schema.create("invoices", table => {
    table.string("id")
    table.string("email")
    table.integer("cents")
    table.integer("cycle")
  })
}
