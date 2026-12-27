export default function Onboarding({ ui, state, literal }) {
  if (state.ready) return ui.column(
    ui.badge("Ready").color("success").icon("checkmark"),
    ui.descriptionList({ Workspace: state.name, Teams: state.tags.join(", ") }),
    ui.button("Edit").icon("pencil").onClick(() => state.ready = 0)
  )
  return ui.wizard("step", [
    ["Workspace", ui.input("name").label("Name").required()],
    ["Teams", ui.tagsInput("tags", "tag")],
    ["Review", ui.text(literal(state.name + ": " + state.tags.join(", ")))]
  ], () => state.ready = 1)
}
