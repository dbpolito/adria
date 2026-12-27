export default function Slider({ ui, state }) {
  return ui.slider("value").color("accent").step(1)
}

export const defaults = {
  "value": 65
}
