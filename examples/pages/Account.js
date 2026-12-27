export default function Account({ ui, state, literal, go, back }) {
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
