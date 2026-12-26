export default function Reorder({ ui, state }) {
  return ui
    .reorder("value")
    .options(["Design", "Engineering", "Research"])
}
