export default function Billing(context) {
// @adria-page Invoice
function Invoice({ db, ui, state }) {
  return ui.form(
    ui.breadcrumbs("Workspace", "Billing"),
    ui.text("Invoice details").size("title"),
    ui.input("reference").label("Reference").readOnly().copyable(),
    ui.input("email").label("Send to").hint("billing@example.com")
      .description("We'll send the receipt here.").required().email().maxLength(120).clearable(true),
    ui.decimal("amount").label("Amount").prefix("$").min(-1000).max(5000).required(),
    ui.select("cycle").label("Frequency").options(["Monthly", "Yearly"])
      .descriptions(["Every month", "Once a year"]),
    ui.button("Save invoice").icon("checkmark").size("md").variant("primary").key("save").submit(),
    ui.badge("Invoice saved").icon("checkmark").color("success").show("saved")
  ).onSubmit(() => {
    const invoices = db.table("invoices")
    const id = state.reference
    const fields = { email: state.email.trim(), cents: Math.round(Number(state.amount) * 100), cycle: state.cycle }
    if (invoices.find(id)) invoices.where("id", id).update(fields)
    else invoices.insert({ id, ...fields })
    state.saved = 1
  })
}
// @adria-page migrations/2026_12_27_000001_create_invoices auto
function CreateInvoices({ schema }) {
  schema.create("invoices", table => {
    table.string("id")
    table.string("email")
    table.integer("cents")
    table.integer("cycle")
  })
}
// @adria-main
  return Invoice(context)
}

export const defaults = {
  "email": "",
  "amount": "29.00",
  "cycle": 0,
  "reference": "INV-2048",
  "saved": 0
}
