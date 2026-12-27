export default function Segmented({ ui, state }) {
  return ui
    .segmented("team")
    .options(["Design", "Engineering", "Research"])
}

export const defaults = {
  "team": 1
}
