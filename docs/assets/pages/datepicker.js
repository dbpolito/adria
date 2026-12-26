export default function DatePicker({ ui, state }) {
  return ui.column(
    ui
      .datePicker("due")
      .label("Due date")
      .hint("Choose a date"),
    ui.text("Selected: {due}").size("small").color("muted"),
  )
}
