export default function Board({ db, ui, state, route, go }) {
  const tasks = db.table("tasks")
  const lanes = db.table("lanes")
  const done = tasks.where("column", "done").count()
  const count = tasks.count()
  function edit(task) {
    state.editing = task ? task.id : ""
    state.name = task ? task.name : ""
    state.notes = task ? task.description : ""
    state.lane = task ? lanes.get().findIndex(l => l.id === task.column) : 0
    go(route.board.task)
  }
  return ui.column(
    ui.row(ui.text("Product launch").size("title"), ui.space(true),
      ...(count < 12 ? [ui.button("New task").key("new").icon("plus").variant("primary").size("small").onClick(() => edit())]
        : [ui.badge("Board full")])),
    ui.text(done + " of " + count + " tasks complete").color("muted"),
    ui.progress(String(Math.round(done * 100 / Math.max(1, count)))).color("success"),
    ui.segmented("view").options(["Board", "Task list"]).color("accent"),
    !count ? ui.emptyState("No tasks", "Add a task to plan the launch.") :
      state.view ? ui.resourceTable(tasks.get(), [
        ui.tableColumn("name").label("Task").width(180),
        ui.tableColumn("column").label("Status").value(task => lanes.find(task.column).name)
          .badge(status => status === "Done" ? "success" : "accent")
      ], {
        bind: "row", sort: "sort", page: "page", limit: 5,
        rowActions: task => ui.button("Edit").size("sm").key("edit-" + task.id).onClick(() => edit(task))
      }) : ui.kanban("tasks").bind("lanes").key("board")
  ).gap(14)
}
