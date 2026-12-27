export default function MonthPicker({ ui, state }) {
  return ui.monthPicker("value").label("Billing month")
}

export const defaults = {
  "value": "2026-12"
}
