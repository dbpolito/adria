export default function Member({ ui, state, back }) {
  return ui.form(
    ui.input("draft").label("Name").required().maxLength(60),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ui.button("Save").variant("primary").submit()
    )
  ).onSubmit(() => {
    const name = state.draft.trim()
    if (state.row) state.people[state.row - 1].name = name
    else state.people.push({ name, plan: "Team", status: "Trial" })
    state.query = ""
    back()
  })
}
