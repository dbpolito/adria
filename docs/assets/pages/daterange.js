export default function DateRange({ ui, state }) {
  return ui.dateRange("value").label("Travel dates")
}

export const defaults = {
  "value": "2026-12-01/2026-12-20"
}
