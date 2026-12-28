export default function Board({ db, ui, state, route, go, literal }) {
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
  function board() {
    // Keep large boards within the page's component budget.
    if (count + state.lanes.length > 140) {
      return ui.kanban("tasks").bind("lanes").key("board").onCardClick(edit)
    }
    // Bound arrays sync back to SQLite after a successful action.
    const columns = state.lanes.map(lane => ({
      ...lane, items: state.tasks.filter(task => task.column === lane.id)
    }))
    function move({ item, source, from, target, to }) {
      columns.find(c => c.id === source).items.splice(from, 1)
      item.column = target
      columns.find(c => c.id === target).items.splice(to, 0, item)
      state.tasks = columns.flatMap(c => c.items)
    }
    return ui.scroll(columns.map(lane =>
      ui.sortable(lane.items, task =>
        ui.card(
          ui.text(literal(task.name)).weight("medium"),
          ui.text(literal(task.description || "No notes")).size("small").color("muted")
        ).pad(12).gap(5).key("task-" + task.id).onClick(() => edit(task))
      ).id(lane.id).group("tasks").itemHeight(90).onMove(move)
        .header(ui.row(ui.text(literal(lane.name)), ui.badge(String(lane.items.length))))
    )).horizontal().width(248).height(294).key("board")
  }
  return ui.column(
    ui.row(ui.text("Product launch").size("title"), ui.space(true),
      ui.button("New task").key("new").icon("plus").variant("primary").size("small").onClick(() => edit())),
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
      }) : board()
  ).gap(14)
}
