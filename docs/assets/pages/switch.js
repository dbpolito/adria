export default function Switch({ ui, state }) {
  return ui.switch("value").label("Send updates")
}

export const defaults = {
  "value": 1
}
