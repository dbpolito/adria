export default function Combo({ ui, state }) {
  return ui
    .combo("value")
    .options(["Design", "Engineering", "Research"])
}

export const defaults = {
  "value": ""
}
