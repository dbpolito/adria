export default function CRM({ db, ui, state }) {
// @adria-page Accounts
function Accounts({ db, ui, state, literal, route, go }) {
  const companies = db.table("companies")
  const contacts = db.table("contacts")
  const stages = ["Trial", "Active", "Pending"]
  const total = companies.sum("amount")
  const open = row => {
    state.account = row.id
    state.company = row.name
    state.stage = stages.indexOf(row.stage)
    state.amount = String(row.amount)
    go(route.accounts.account)
  }
  return ui.column(
    ui.row(ui.text("Accounts").size("title"), ui.space(true),
      ui.button("New account").icon("plus").key("new").variant("primary")
        .onClick(() => open({ id: "", name: "", stage: "Trial", amount: 0 }))),
    ui.grid(
      ui.kpi(String(companies.count())).label("Companies"),
      ui.kpi("$" + String(total).replace(/\B(?=(\d{3})+(?!\d))/g, ",")).label("Annual value").color("success"),
      ui.kpi(String(contacts.count())).label("Contacts")
    ).columns(3).minWidth(105),
    ui.input("query").hint("Search companies or stages").clearable().onChange(() => state.page = 0),
    ui.resourceTable(companies, [
      ui.tableColumn("name").label("Company").width(140).render((name, company) => {
        const count = contacts.where("company", company.id).count()
        return ui.column(
          ui.text(literal(name)).weight("medium"),
          ui.text(count === 1 ? "1 contact" : count + " contacts").size("small").color("muted")
        ).gap(2)
      }),
      ui.tableColumn("amount").label("Annual").format("usd").align("end").searchable(false),
      ui.tableColumn("stage").label("Stage").align("center")
        .badge(stage => stage === "Active" ? "success" : stage === "Pending" ? "amber" : "accent")
    ], {
      bind: "row", sort: "sort", filter: "query", page: "page", limit: 5,
      rowActions: company => ui.button("Open").size("sm").key("open-" + company.id).onClick(() => open(company))
    })
  ).gap(16)
}
// @adria-page Account
function Account({ db, ui, state, literal, route, go, back }) {
  const companies = db.table("companies")
  const contacts = db.table("contacts")
  const stages = ["Trial", "Active", "Pending"]
  const account = state.account && companies.find(state.account)
  const people = account ? contacts.where("company", state.account).get() : []
  const save = () => {
    const fields = { name: state.company.trim(), stage: stages[state.stage], amount: Number(state.amount) }
    if (account) companies.where("id", account.id).update(fields)
    else companies.insert({ id: "co" + state.sequence.next++, ...fields })
    state.query = ""
    state.page = 0
    back()
  }
  return ui.column(
    ui.card(
      ui.text("Account details").size("title"),
      ui.form(
        ui.input("company").label("Company").required().maxLength(64)
          .validate(name => companies.get().some(c => c.id !== state.account && c.name.toLowerCase() === name.trim().toLowerCase()) ? "Company already exists." : ""),
        ui.row(
          ui.decimal("amount", 0).prefix("$").label("Annual value").required().min(0).max(10000000),
          ui.select("stage").label("Stage").options(stages).reactive(false)
        ),
        ui.row(
          ui.space(true),
          ui.button("Cancel").size("small").variant("ghost").onClick(back),
          ui.button("Save account").size("small").variant("primary").key("save").submit()
        )
      ).onSubmit(save)
    ).pad(20).gap(16),
    ...(account ? [ui.card(
      ui.row(ui.text("Contacts").size("title"), ui.badge(String(people.length)).color("accent"), ui.space(true),
        ui.button("New contact").key("new-contact").size("small").icon("plus").onClick(() => {
          state.person = ""
          state.email = ""
          go(route.accounts.account.contact)
        })),
      ...people.map(p => ui.row(
        ui.avatar(literal(p.name.slice(0,1))).color("mint"),
        ui.column(ui.text(literal(p.name)).weight("medium"), ui.text(literal(p.email)).size("small").color("muted")).gap(4),
        ui.button("Remove").variant("ghost").color("rose").confirm("Remove this contact?").onClick(() => contacts.where("id", p.id).delete())
      ).tracks([40,"1fr",92])),
      ...(people.length ? [] : [ui.text("No contacts yet").color("muted"), ui.button("Delete account").variant("danger").confirm("Delete this account?").onClick(() => {
        companies.where("id", account.id).delete()
        back()
      })])
    ).pad(20).gap(16)] : [])
  ).gap(20)
}
// @adria-page Contact
function Contact({ db, ui, state, literal, back }) {
  const account = db.table("companies").find(state.account)
  const contacts = db.table("contacts")
  return ui.form(
    ui.text(literal(account.name)).color("muted"),
    ui.input("person").label("Full name").required().maxLength(60),
    ui.input("email").label("Work email").email().required().maxLength(100),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ui.button("Add contact").submit().variant("primary")
    )
  ).onSubmit(() => {
    contacts.insert({ id: "p" + state.sequence.next++, company: account.id, name: state.person.trim(), email: state.email.trim() })
    back()
  })
}
// @adria-page migrations/2026_12_27_000001_create_crm auto
function CreateCRM({ schema, db }) {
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
  db.table("companies").insert([
    {"id": "co1", "name": "Northwind", "amount": 18000, "stage": "Active"},
    {"id": "co2", "name": "Paper Mill", "amount": 9600, "stage": "Trial"},
    {"id": "co3", "name": "Linden", "amount": 4800, "stage": "Pending"},
    {"id": "co4", "name": "Atlas", "amount": 24000, "stage": "Active"},
    {"id": "co5", "name": "Alpine", "amount": 3600, "stage": "Trial"},
    {"id": "co6", "name": "Estuary", "amount": 8000, "stage": "Pending"}
  ])
  db.table("contacts").insert([
    {"id": "p1", "company": "co1", "name": "Ari Lee", "email": "ari@example.org"},
    {"id": "p2", "company": "co2", "name": "Sam Fox", "email": "sam@example.org"}
  ])
}
// @adria-main
  const companies = db.table("companies")
  const account = state.account && companies.find(state.account)
  return ui.page().title("Accounts CRM").color("amber").preview(ui.column(
    ui.text("Accounts CRM").size("title"),
    ui.text(companies.count() + " companies").size("display"),
    ui.text(db.table("contacts").count() + " contacts").color("amber")
  )).density("md").detail(ui.routes("route",
    ui.route("accounts", Accounts).child(
      ui.route("account", Account)
        .title(account ? account.name : "New account")
        .onLeave(() => { state.account = ""; state.row = 0 })
        .child(ui.route("contact", Contact).title("New contact"))
    )
  ))
}

export const defaults = {
  "query": "",
  "page": 0,
  "row": 0,
  "sort": 0,
  "route": "accounts",
  "account": "",
  "company": "",
  "amount": "0",
  "stage": 0,
  "person": "",
  "email": "",
  "sequence": {
    "next": 10
  }
}
