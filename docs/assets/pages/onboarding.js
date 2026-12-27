export default function Onboarding({ ui }) {
// @adria-page Setup
function Setup({ ui, state, literal, go }) {
  return ui.wizard("step", [
    ["Workspace", ui.input("name").label("Name").required()],
    ["Teams", ui.tagsInput("tags", "tag")],
    ["Review", ui.text(literal(state.name + ": " + state.tags.join(", ")))]
  ], () => go("ready"))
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
  return ui.routes("route", {
    setup: { render: Setup },
    ready: { parent: "setup", title: "Ready", render: Ready }
  })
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
