export default function Task({ db, ui, state, back }) {
  const tasks = db.table("tasks")
  const lanes = db.table("lanes").get()
  const selected = tasks.find(state.editing)
  return ui.form(
    ui.input("name").label("Task").required().maxLength(40),
    ui.input("notes").label("Details").maxLength(120),
    ui.select("lane").options(lanes.map(l => l.name)).label("Status").reactive(false),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ...(selected ? [ui.button("Delete").variant("danger").confirm("Delete task?").onClick(() => {
        tasks.where("id", selected.id).delete()
        back()
      })] : []),
      ui.button("Save task").submit().key("save").variant("primary")
    )
  ).onSubmit(() => {
    const fields = { name: state.name.trim(), description: state.notes.trim(), column: lanes[state.lane].id }
    if (selected) tasks.where("id", selected.id).update(fields)
    else tasks.insert({ id: "task" + state.sequence.next++, ...fields })
    back()
  })
}
