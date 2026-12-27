export default function MultiSelect({ ui, state }) {
  return ui
    .multiSelect("value")
    .options(["Design", "Engineering", "Research"])
}

export const defaults = {
  "value": "0,2"
}
