export default function Progress({ ui, state }) {
  return ui.progress("{used}").color("mint")
}

export const defaults = {
  "used": 72
}
