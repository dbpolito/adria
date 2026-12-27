export default function CRM({ ui, state }) {
// @adria-page Accounts
function Accounts({ ui, state, literal, go }) {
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
// @adria-page Account
function Account({ ui, state, literal, go, back }) {
  const companies = ui.records("companies")
  const contacts = ui.records("contacts")
  const account = companies.get(state.account)
  const people = contacts.where("company", state.account)
  const save = () => {
    const fields = { name: state.company.trim(), stage: state.stage, amount: Number(state.amount) }
    if (account) companies.edit(account.id, fields)
    else companies.add({ id: "co" + state.sequence.next++, ...fields })
    state.query = ""
    state.page = 0
    back()
  }
  return ui.column(
    ui.form(
      ui.input("company").label("Company").required().maxLength(64)
        .validate(name => companies.rows.some(c => c.id !== state.account && c.name.toLowerCase() === name.trim().toLowerCase()) ? "Company already exists." : ""),
      ui.row(
        ui.decimal("amount", 0).prefix("$").label("Annual value").required().min(0).max(10000000),
        ui.select("stage").label("Stage").options(["Trial", "Active", "Pending"]).reactive(false)
      ),
      ui.buttonGroup(
        ui.button("Cancel").onClick(back),
        ui.button("Save account").variant("primary").key("save").submit()
      )
    ).onSubmit(save),
    ...(account ? [
      ui.divider(true),
      ui.row(ui.text("Contacts").size("title"), ui.space(true),
        ui.button("New contact").size("small").icon("plus").onClick(() => {
          state.person = ""
          state.email = ""
          go("contact")
        })),
      ...people.map(p => ui.row(
        ui.text(literal(p.name)), ui.text(literal(p.email)).color("muted"),
        ui.button("Remove").variant("ghost").confirm("Remove this contact?").onClick(() => contacts.remove(p.id))
      )),
      ...(people.length ? [] : [ui.button("Delete account").variant("danger").confirm("Delete this account?").onClick(() => {
        companies.remove(account.id)
        back()
      })])
    ] : [])
  ).gap(14)
}
// @adria-page Contact
function Contact({ ui, state, literal, back }) {
  const account = ui.records("companies").get(state.account)
  const contacts = ui.records("contacts")
  return ui.form(
    ui.text(literal(account.name)).color("muted"),
    ui.input("person").label("Full name").required().maxLength(60),
    ui.input("email").label("Work email").email().required().maxLength(100),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ui.button("Add contact").submit().variant("primary")
    )
  ).onSubmit(() => {
    contacts.add({ id: "p" + state.sequence.next++, company: account.id, name: state.person.trim(), email: state.email.trim() })
    back()
  })
}
// @adria-main
  const companies = ui.records("companies")
  const account = companies.get(state.account)
  return ui.page().title("Accounts CRM").color("amber").preview(ui.column(
    ui.text("Accounts CRM").size("title"),
    ui.text(companies.rows.length + " companies").size("display"),
    ui.text(state.contacts.length + " contacts").color("amber")
  )).density("md").detail(ui.routes("route", {
    accounts: { render: Accounts },
    account: {
      parent: "accounts", render: Account, title: account ? account.name : "New account",
      leave: () => { state.account = ""; state.row = 0 }
    },
    contact: { parent: "account", render: Contact, title: "New contact" }
  }))
}
