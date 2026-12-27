export default function Directory({ ui, state }) {
// @adria-page Members
function Members({ db, ui, state, route, go }) {
  const members = db.table("people")
  const rows = members.get()
  function activate(person) {
    members.where("id", person.id).update({ status: "Active" })
  }
  function edit(person) {
    state.row = person ? rows.indexOf(person) + 1 : 0
    state.member = person ? person.id : 0
    state.draft = person ? person.name : ""
    go(route.members.member)
  }
  const add = () => edit()
  return ui.column(
    ui.text("Members").size("title"),
    ui.row(
      ui.input("query").hint("Search members").clearable(true),
      rows.length < 100 ? ui.button("Add member").icon("plus").onClick(add) : ui.text("100 members")
    ),
    ui.resourceTable(rows, [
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
            members.where("id", person.id).delete()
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
// @adria-page Member
function Member({ db, ui, state, back }) {
  const members = db.table("people")
  return ui.form(
    ui.input("draft").label("Name").required().maxLength(60),
    ui.buttonGroup(
      ui.button("Cancel").onClick(back),
      ui.button("Save").variant("primary").submit()
    )
  ).onSubmit(() => {
    const name = state.draft.trim()
    if (state.member) members.where("id", state.member).update({ name })
    else members.insert({ name, plan: "Team", status: "Trial" })
    state.query = ""
    back()
  })
}
// @adria-page migrations/2026_12_27_000001_create_directory auto
function CreateDirectory({ schema, db }) {
  schema.create("people", table => {
    table.id()
    table.string("name")
    table.string("plan")
    table.string("status")
  })
  db.table("people").insert([
    {"id": 1, "name": "Ada", "plan": "Studio", "status": "Active"},
    {"id": 2, "name": "Grace", "plan": "Team", "status": "Trial"},
    {"id": 3, "name": "Lin", "plan": "Studio", "status": "Trial"}
  ])
}
// @adria-main
  return ui.routes("route",
    ui.route("members", Members).child(
      ui.route("member", Member).title(state.row ? "Edit member" : "Add member")
    )
  )
}

export const defaults = {
  "query": "",
  "draft": "",
  "route": "members",
  "row": 0,
  "member": 0,
  "checked": "",
  "sort": 0
}
