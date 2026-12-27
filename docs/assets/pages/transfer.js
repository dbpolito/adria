export default function Transfer({ ui, state }) {
  return ui
    .transfer("value")
    .options(["Design", "Engineering", "Research"])
}

export const defaults = {
  "value": "1"
}
