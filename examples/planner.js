import Board from "./pages/Board.js"
import Task from "./pages/Task.js"

export default function Planner({ db, ui, state }) {
  const tasks = db.table("tasks")
  const done = tasks.where("column", "done").count()
  const count = tasks.count()
  return ui.page().title("Project planner").color("mint").preview(ui.column(
    ui.text("Project planner").size("title"),
    ui.text(done + " of " + count + " tasks complete"),
    ui.progress(String(Math.round(done * 100 / Math.max(1, count)))).color("mint")
  )).detail(ui.routes("route", {
    board: { render: Board },
    task: {
      parent: "board", render: Task, title: state.editing ? "Edit task" : "New task",
      leave: () => { state.editing = ""; state.row = 0 }
    }
  }))
}

export const defaults = {
  "route": "board",
  "view": 0,
  "lane": 0,
  "row": 0,
  "sort": 0,
  "page": 0,
  "editing": "",
  "name": "",
  "notes": "",
  "sequence": {
    "next": 5
  }
}
