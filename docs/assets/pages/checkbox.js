export default function Checkbox({ ui, state }) {
  return ui.checkbox("value").label("Send updates")
}

export const defaults = {
  "value": 1
}
