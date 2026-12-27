export default function Gauge({ ui, state }) {
  return ui.gauge("{used}").color("mint")
}

export const defaults = {
  "used": 72
}
