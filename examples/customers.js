import Companies from "./pages/Companies.js"

export default function Customers({ ui, state, literal, share, widget }) {
  const rows = state.accounts
  return ui.page()
    .title("Customers")
    .color("mint")
    .preview(
      ui.column(
        ui.text("Relationships").size("small").color("muted"),
        ui.text(rows.length + " companies").size("display"),
        ui.text("Accounts and opportunities").size("small").color("mint"),
      ),
    )
    .detail(Companies({ ui, state, literal, share, widget }))
}
