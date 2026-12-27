export default function Ready({ ui, state, back }) {
  return ui.column(
    ui.badge("Ready").color("success").icon("checkmark"),
    ui.descriptionList({ Workspace: state.name, Teams: state.tags.join(", ") }),
    ui.button("Edit").icon("pencil").onClick(back)
  )
}
