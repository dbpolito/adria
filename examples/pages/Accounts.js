export default function Accounts({ db, ui, state, literal, go }) {
  const companies = db.table("companies")
  const contacts = db.table("contacts")
  const stages = ["Trial", "Active", "Pending"]
  const total = companies.sum("amount")
  const people = contacts.get()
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
      ui.kpi(String(companies.count())).label("Companies"),
      ui.kpi("$" + String(total).replace(/\B(?=(\d{3})+(?!\d))/g, ",")).label("Annual value").color("success"),
      ui.kpi(String(contacts.count())).label("Contacts")
    ).columns(3).minWidth(105),
    ui.input("query").hint("Search companies or stages").clearable(),
    ui.resourceTable(companies, [
      ui.tableColumn("name").label("Company").width(140).render((name, company) => {
        const count = people.filter(p => p.company === company.id).length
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
