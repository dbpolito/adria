export default function Contact({ db, ui, state, literal, back }) {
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
