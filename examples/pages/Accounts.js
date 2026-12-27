export default function Accounts({ ui, state, literal, go }) {
  const companies = ui.records("companies")
  const contacts = ui.records("contacts")
  const stages = ["Trial", "Active", "Pending"]
  const total = companies.rows.reduce((sum, c) => sum + c.amount, 0)
  const open = row => {
    state.account = row.id
    state.company = row.name
    state.stage = row.stage
    state.amount = String(row.amount)
    go("account")
  }
  return ui.column(
    ui.row(ui.text("Accounts").size("title"), ui.space(true),
      ui.button("New account").icon("plus").key("new").variant("primary")
        .onClick(() => open({ id: "", name: "", stage: 0, amount: 0 }))),
    ui.grid(
      ui.kpi(String(companies.rows.length)).label("Companies"),
      ui.kpi("$" + String(total).replace(/\B(?=(\d{3})+(?!\d))/g, ",")).label("Annual value").color("success"),
      ui.kpi(String(contacts.rows.length)).label("Contacts")
    ).columns(3).minWidth(105),
    ui.input("query").hint("Search companies or stages").clearable(),
    ui.resourceTable(companies.rows, [
      ui.tableColumn("name").label("Company").width(140).render((name, company) => {
        const count = contacts.where("company", company.id).length
        return ui.column(
          ui.text(literal(name)).weight("medium"),
          ui.text(count === 1 ? "1 contact" : count + " contacts").size("small").color("muted")
        ).gap(2)
      }),
      ui.tableColumn("amount").label("Annual").format("usd").align("end").searchable(false),
      ui.tableColumn("stage").label("Stage").align("center").value(c => stages[c.stage])
        .badge(stage => stage === "Active" ? "success" : stage === "Pending" ? "amber" : "accent")
    ], {
      bind: "row", sort: "sort", filter: "query", page: "page", limit: 5,
      rowActions: company => ui.button("Open").size("sm").key("open-" + company.id).onClick(() => open(company))
    })
  ).gap(16)
}
