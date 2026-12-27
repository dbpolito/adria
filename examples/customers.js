import Companies from "./pages/Companies.js"

export default function Customers({ db, ui, state, literal, share, widget }) {
  const accounts = db.table("accounts")
  return ui.page()
    .title("Customers")
    .color("mint")
    .preview(
      ui.column(
        ui.text("Relationships").size("small").color("muted"),
        ui.text(accounts.count() + " companies").size("display"),
        ui.text("Accounts and opportunities").size("small").color("mint"),
      ),
    )
    .detail(Companies({ accounts, ui, state, literal, share, widget }))
}
