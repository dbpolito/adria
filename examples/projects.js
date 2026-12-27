import Roadmap from "./pages/Roadmap.js"

export default function Projects({ ui, state, literal }) {
  const { tasks } = state
  const done = tasks.filter((task) => task.column === "done").length
  return ui.page()
    .title("Product roadmap")
    .color("blue")
    .preview(
      ui.column(
        ui.text("Product roadmap").size("small").color("muted"),
        ui.text(tasks.length + " tasks").size("display"),
        ui.text(done + " completed")
          .size("small")
          .color("blue"),
      ),
    )
    .detail(Roadmap({ ui, state, literal }))
}

export const defaults = {
  "task": "",
  "description": "",
  "column": 0,
  "manage": 0,
  "columnName": ""
}
