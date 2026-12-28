export default function Planner({ db, ui, state }) {
// @adria-page Board
function Board({ db, ui, state, route, go, literal }) {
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
// @adria-page Task
function Task({ db, ui, state, back }) {
  const tasks = db.table("tasks")
  const lanes = db.table("lanes").get()
  const selected = tasks.find(state.editing)
  return ui.form(
    ui.input("name").label("Task").required().maxLength(40),
    ui.input("notes").label("Details").maxLength(120),
    ui.select("lane").options(lanes.map(l => l.name)).label("Status").reactive(false),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ...(selected ? [ui.button("Delete").variant("danger").confirm("Delete task?").onClick(() => {
        tasks.where("id", selected.id).delete()
        back()
      })] : []),
      ui.button("Save task").submit().key("save").variant("primary")
    )
  ).onSubmit(() => {
    const fields = { name: state.name.trim(), description: state.notes.trim(), column: lanes[state.lane].id }
    if (selected) tasks.where("id", selected.id).update(fields)
    else tasks.insert({ id: "task" + state.sequence.next++, ...fields })
    back()
  })
}
// @adria-page migrations/2026_12_27_000001_create_planner auto
function CreatePlanner({ schema, db }) {
  schema.create("lanes", table => {
    table.bind()
    table.string("id")
    table.string("name")
  })
  schema.create("tasks", table => {
    table.bind()
    table.string("id")
    table.string("name")
    table.string("description")
    table.string("column").references("lanes")
  })
  db.table("lanes").insert([
    {"id": "todo", "name": "To do"},
    {"id": "doing", "name": "In progress"},
    {"id": "done", "name": "Done"}
  ])
  db.table("tasks").insert([
    {"id": "task1", "name": "Launch email", "description": "Write the announcement", "column": "todo"},
    {"id": "task2", "name": "Help center", "description": "Review the FAQ", "column": "todo"},
    {"id": "task3", "name": "Checkout", "description": "Test the trial flow", "column": "doing"},
    {"id": "task4", "name": "Pricing", "description": "Publish plans", "column": "done"}
  ])
}
// @adria-main
  const tasks = db.table("tasks")
  const done = tasks.where("column", "done").count()
  const count = tasks.count()
  return ui.page().title("Project planner").color("mint").preview(ui.column(
    ui.text("Project planner").size("title"),
    ui.text(done + " of " + count + " tasks complete"),
    ui.progress(String(Math.round(done * 100 / Math.max(1, count)))).color("mint")
  )).detail(ui.routes("route",
    ui.route("board", Board).child(
      ui.route("task", Task)
        .title(state.editing ? "Edit task" : "New task")
        .onLeave(() => { state.editing = ""; state.row = 0 })
    )
  ))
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
