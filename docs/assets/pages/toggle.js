export default function Toggle({ ui, state }) {
  return ui.toggle("value").label("Send updates")
}

export const defaults = {
  "value": 1
}
