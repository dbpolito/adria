export default function Member({ db, ui, state, back }) {
  const members = db.table("people")
  return ui.form(
    ui.input("draft").label("Name").required().maxLength(60),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ui.button("Save").variant("primary").submit()
    )
  ).onSubmit(() => {
    const name = state.draft.trim()
    if (state.member) members.where("id", state.member).update({ name })
    else members.insert({ name, plan: "Team", status: "Trial" })
    state.query = ""
    back()
  })
}
