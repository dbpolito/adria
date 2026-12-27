export default function Radio({ ui, state }) {
  return ui
    .radio("team")
    .options(["Design", "Engineering", "Research"])
}

export const defaults = {
  "team": 1
}
