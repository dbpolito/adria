export default function Reorder({ ui, state }) {
  return ui
    .reorder("value")
    .options(["Design", "Engineering", "Research"])
}

export const defaults = {
  "value": "1,0,2"
}
