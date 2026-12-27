export default function List({ ui, state }) {
  return ui
    .list(["Design", "Engineering", "Research"])
    .bind("current")
    .style("chips")
}

export const defaults = {
  "current": 1
}
