export default function Customers({ ui, state, literal, share, widget }) {
  const rows = state.accounts
  const total = rows.reduce((sum, row) => sum + row[2], 0)
  const active = rows.filter((r) => r[3] === "Active").length
  const add = () => {
    const name = state.name.trim()
    if (!name || rows.some((r) => r[0] === name)) throw Error("Enter a unique company name")
    rows.push([name, "You", state.value * 100, "Trial"])
    state.name = ""
    state.query = ""
    state.page = 0
    if (widget("analytics")) share("analytics", { state: { customers: rows.length } })
  }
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
    .detail(
      ui.dashboard(
        [
          ui.kpi(String(rows.length)).label("Companies").pad(0),
          ui.kpi("$" + total.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","))
            .label("Pipeline value")
            .pad(0),
          ui.kpi(String(active)).label("Active accounts").pad(0),
        ],
        ui.divider(true),
        ui.resourceList(
          [
            ui.input("query").hint("Search…"),
            ui.link("Revenue report").bind("analytics").align("center").color("muted"),
            ui.dialog(
              ui.input("name").label("Company").hint("Company name"),
              ui.stepper("value").label("Value in $100 units").max(100).reactive(false),
            )
              .label("+   Company")
              .title("New company")
              .color("accent")
              .height(156)
              .secondary("Cancel")
              .primary(ui.button("Add company").key("add").onClick(add).required(["name"])),
          ],
          ui.table([["Company", "Owner", "Value", "Stage"], ...rows.map((r) => r.map(literal))])
            .key("accounts")
            .options(["text", "text", "usd", "status"])
            .filter("query")
            .sort("sort")
            .selection("selected")
            .page("page")
            .bind("record")
            .limit(6)
            .color("accent")
            .expanded(
              rows.map(
                (r) => literal(r[0]) + "   /   Account lead: " + literal(r[1]) + "   /   " + r[3],
              ),
            ),
        ),
      ),
    )
}
