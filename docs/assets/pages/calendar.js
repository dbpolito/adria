export default function Calendar({ ui, state }) {
  return ui.calendar("value").year(2026).month(12)
}

export const defaults = {
  "value": 14
}
