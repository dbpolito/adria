import CreateInvoices from "./migrations/CreateInvoices.js"
import Invoice from "./pages/Invoice.js"

export default function Billing(context) {
  context.db.migrate(CreateInvoices)
  return Invoice(context)
}
