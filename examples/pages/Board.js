export default function Board({ db, ui, state, route, go, literal }) {
  const tasks = db.table("tasks")
  const lanes = db.table("lanes")
  const done = tasks.where("column", "done").count()
  const count = tasks.count()
  function edit(task) {
    state.editing = task ? task.id : ""
    state.name = task ? task.name : ""
    state.notes = task ? task.description : ""
    const details = task && state.details[task.id]
    state.owner = details?.[0] ?? 0
    state.priority = details?.[1] ?? 0
    state.lane = task ? lanes.get().findIndex(l => l.id === task.column) : 0
    go(route.board.task)
  }
  function board() {
    // Bound arrays sync back to SQLite after a successful action.
    const columns = state.lanes.map(lane => ({
      ...lane, items: state.tasks.filter(task => task.column === lane.id)
    }))
    function move({ source, from, target, to }) {
      const items = id => columns.find(c => c.id === id).items
      ui.moveItem(items(source), from, items(target), to).column = target
      state.tasks = columns.flatMap(c => c.items)
    }
    const query = state.search.trim().toLowerCase()
    function matches(task) {
      const [owner, priority] = state.details[task.id] ?? [0, 0]
      return (!state.ownerFilter || owner === state.ownerFilter - 1) &&
        (!state.priorityFilter || priority === state.priorityFilter - 1) &&
        (task.name + " " + task.description).toLowerCase().includes(query)
    }
    return ui.sortable(columns, lane => {
      const visible = lane.items.filter(matches).map(task => {
        const [owner, priority] = state.details[task.id] ?? [0, 0]
        return { ...task, owner: state.owners[owner], priority: state.priorities[priority] }
      })
      const list = ui.sortable(visible, task =>
        ui.card(
          ui.text(task.name).weight("medium"),
          ui.text(task.description).size("small").color("muted"),
          ui.row(ui.badge(task.priority).color("blue"), ui.text(task.owner).size("small").align("end")).minWidth(72).gap(6)
        ).pad(10).gap(6)
      ).virtual(["name", "description", "priority", "owner"]).onItemClick(edit)
        .id(lane.id).group("tasks").itemHeight(108)
        .header(ui.row(ui.text(literal(lane.name)).weight("medium"), ui.text(String(visible.length)).color("muted").align("end")).minWidth(72).gap(4))
      // Filtered indices refer to visible tasks; map the insertion back to the full list.
      return list.onMove(event => {
        const destination = columns.find(c => c.id === event.target).items
        const rest = destination.filter(t => t.id !== event.item.id)
        const next = rest.filter(matches)[event.to]
        move({ ...event, from: lane.items.findIndex(t => t.id === event.item.id), to: next ? rest.indexOf(next) : rest.length })
      })
    }).horizontal().width(220).fillHeight(270).key("board")
      .onMove(({ from, to }) => ui.moveItem(state.lanes, from, state.lanes, to))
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
      }) : ui.column(ui.responsive(140,
        ui.input("search").hint("Search tasks").icon("search").clearable().onChange(() => state.page = 0),
        ui.select("ownerFilter").options(["All assignees", ...state.owners]),
        ui.select("priorityFilter").options(["All priorities", ...state.priorities])
      ), board())
  ).gap(14)
}
