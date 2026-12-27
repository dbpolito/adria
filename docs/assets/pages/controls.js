export default function Controls(context) {
// @adria-page Buttons
function Buttons({ ui, state }) {
  const save = () => state.saved = 1
  return ui.column(
    ui.text("Button variants").size("title"),
    ui.grid(["outline", "primary", "filled", "ghost", "subtle", "danger"].map(name =>
      ui.button(name).size("md").variant(name).onClick(save)
    )).columns(3).minWidth(88),
    ui.text("Control sizes").size("title"),
    ui.row(["sm", "md", "lg"].map(size =>
      ui.button("Add").icon("lucide:circle-plus").size(size).onClick(save)
    )),
    ui.text("Semantic colors").size("title"),
    ui.grid(["success", "info", "warning", "danger"].map(color =>
      ui.badge(color).color(color)
    )).columns(4).minWidth(85),
    ui.dialog(
      ui.input("draft").label("Display name").clearable(true),
      ui.dialog(ui.text("Use your public name.")).label("Name guidelines").panelWidth(330)
    ).label("Edit profile").trailingIcon("lucide:arrow-right").panelWidth(440)
      .confirmDiscard().secondary("Cancel").primary(ui.button("Save").onClick(save)),
    ui.text("Action completed").color("success").show("saved")
  )
}
// @adria-main
  return Buttons(context)
}

export const defaults = {
  "draft": "Ada",
  "saved": 0
}
