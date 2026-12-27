export default function Workflow({ ui, state }) {
  return ui
    .workflow("points")
    .options(["Design", "Engineering", "Research"])
    .bind("index")
}

export const defaults = {
  "points": "15,40,50,70,85,30",
  "index": 0
}
