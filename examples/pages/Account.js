export default function Account({ db, ui, state, literal, route, go, back }) {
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
