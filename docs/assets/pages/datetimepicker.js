export default function DateTimePicker({ ui, state }) {
  return ui.dateTimePicker("start").label("Starts at")
}

export const defaults = {
  "start": "2026-12-15T14:30"
}
