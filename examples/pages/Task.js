export default function Task({ ui, state, back }) {
  const tasks = ui.records("tasks")
  const lanes = ui.records("lanes")
  const selected = tasks.get(state.editing)
  return ui.form(
    ui.input("name").label("Task").required().maxLength(40),
    ui.input("notes").label("Details").maxLength(120),
    ui.select("lane").options(lanes.rows.map(l => l.name)).label("Status").reactive(false),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ...(selected ? [ui.button("Delete").variant("danger").confirm("Delete task?").onClick(() => {
        tasks.remove(selected.id)
        back()
      })] : []),
      ui.button("Save task").submit().key("save").variant("primary")
    )
  ).onSubmit(() => {
    const fields = { name: state.name.trim(), description: state.notes.trim(), column: lanes.rows[state.lane].id }
    if (selected) tasks.edit(selected.id, fields)
    else tasks.add({ id: "task" + state.sequence.next++, ...fields })
    back()
  })
}
