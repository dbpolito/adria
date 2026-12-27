export default function Onboarding({ ui }) {
// @adria-page Setup
function Setup({ ui, state, literal, route, go }) {
  return ui.wizard("step", [
    ["Workspace", ui.input("name").label("Name").required()],
    ["Teams", ui.tagsInput("tags", "tag")],
    ["Review", ui.text(literal(state.name + ": " + state.tags.join(", ")))]
  ], () => go(route.setup.ready))
}
// @adria-page Ready
function Ready({ ui, state, back }) {
  return ui.column(
    ui.badge("Ready").color("success").icon("checkmark"),
    ui.descriptionList({ Workspace: state.name, Teams: state.tags.join(", ") }),
    ui.button("Edit").icon("pencil").onClick(back)
  )
}
// @adria-main
  return ui.routes("route",
    ui.route("setup", Setup).child(ui.route("ready", Ready))
  )
}

export const defaults = {
  "step": 0,
  "name": "",
  "tag": "",
  "tags": [
    "Product",
    "Sales"
  ],
  "route": "setup"
}
