export default function Workflow({ ui, state }) {
  return ui
    .workflow("points")
    .options(["Design", "Engineering", "Research"])
    .bind("index")
}
