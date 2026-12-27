export default function Members({ ui, state, go }) {
  function activate(person) {
    person.status = "Active"
  }
  function edit(person) {
    state.row = person ? state.people.indexOf(person) + 1 : 0
    state.draft = person ? person.name : ""
    go("member")
  }
  const add = () => edit()
  return ui.column(
    ui.text("Members").size("title"),
    ui.row(
      ui.input("query").hint("Search members").clearable(true),
      state.people.length < 100 ? ui.button("Add member").icon("plus").onClick(add) : ui.text("100 members")
    ),
    ui.resourceTable(state.people, [
      ui.tableColumn("name").label("Name").width(135),
      ui.tableColumn("plan").label("Plan").width(85).sortable(false),
      ui.tableColumn("status").label("Status").format("status")
    ], {
      bind: "row", selection: "checked", sort: "sort", filter: "query",
      rowActions: person => ui.buttonGroup(
        ui.button("Edit").onClick(() => edit(person)),
        ui.dropdown(
          ui.button("Activate").onClick(() => activate(person)),
          ui.button("Remove").variant("danger").confirm("Remove this member?").onClick(() => {
            state.people.splice(state.people.indexOf(person), 1)
            state.row = 0
            state.checked = ""
          })
        ).label("More")
      ).align("end"),
      bulkActions: [
        { label: "Activate checked", variant: "filled", run: people => {
          people.forEach(activate)
          state.checked = ""
        } }
      ],
      empty: ui.emptyState("No members", "Add a member to get started.", ui.button("Add").onClick(add))
    })
  )
}
