export default function Roadmap({ ui, state, literal }) {
  const { tasks, columns } = state
  const done = tasks.filter((task) => task.column === "done").length
  const current = columns[state.column]
  const nextId = (items, prefix) => {
    let i = 1
    const ids = new Set(items.map(item => item.id))
    while (ids.has(prefix + i)) i++
    return prefix + i
  }
  const add = () => {
    if (!state.task.trim()) throw Error("Enter a task")
    tasks.push({
      id: nextId(tasks, "task"),
      name: state.task.trim(),
      description: state.description.trim(),
      column: current.id,
    })
    state.task = ""
    state.description = ""
  }
  const columnName = () => {
    const name = state.columnName.trim()
    if (!name || columns.some((c) => c.name === name)) throw Error("Enter a unique column name")
    state.columnName = ""
    return name
  }
  const move = (offset) => {
    const target = state.column + offset
    if (!columns[target]) return
    columns.splice(state.column, 1)
    columns.splice(target, 0, current)
    state.column = target
  }
  const controls = ui.column(
    ui.row(
      ui.input("columnName").hint("Column name"),
      ui.button("Rename")
        .key("rename")
        .onClick(() => (current.name = columnName())),
      ui.button("+ Column")
        .key("append")
        .onClick(() => {
          columns.push({ id: nextId(columns, "column"), name: columnName() })
          state.column = columns.length - 1
        }),
    ),
    ui.row(
      ui.button("Move left")
        .variant("ghost")
        .key("left")
        .onClick(() => move(-1)),
      ui.button("Move right")
        .variant("ghost")
        .key("right")
        .onClick(() => move(1)),
      ui.button("Remove")
        .variant("danger")
        .confirm("Remove this column?")
        .key("remove")
        .onClick(() => {
          if (current.id === "done") throw Error("Keep the completion column for progress tracking")
          if (tasks.some((t) => t.column === current.id)) throw Error("Move the tasks first")
          columns.splice(state.column, 1)
          state.column = 0
        }),
    ),
  )
    .show("manage")
    .equals(1)
  return ui.column(
    ui.row(
      ui.select("column")
        .options(columns.map((c) => literal(c.name)))
        .label("Column"),
      ui.toggle("manage").label("Manage columns"),
      ui.link("Settings").bind("settings").color("muted").align("end"),
    ),
    controls,
    ui.row(
      ui.input("task").hint("New task…").key("entry").onSubmit(add),
      ui.input("description").hint("Description").key("notes").onSubmit(add),
      ui.button("+   Add task").onClick(add).key("create").variant("primary").required(["task"]),
    ),
    ui.divider(true),
    ui.kanban("tasks").bind("columns").key("board").onCardClick(task =>
      ui.dialog(
        ui.badge(literal(columns.find(column => column.id === task.column).name)).color("lilac"),
        ui.text(literal(task.description || "No description"))
      ).title(literal(task.name)).secondary("Close")
    ),
    ui.progress(String(Math.round((done * 100) / Math.max(1, tasks.length)))).color("mint"),
    ui.text(done + " of " + tasks.length + " tasks complete")
      .size("small")
      .color("muted"),
  ).gap(16)
}
