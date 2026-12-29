export default function Controls(context) {
// @adria-page Buttons
function Buttons({ ui, state }) {
  const save = () => state.saved = 1
  const section = (title, ...items) => ui.column(
    ui.text(title).size("title"), ...items
  ).gap(16)
  const profile = ui.dialog(
      ui.input("draft").label("Display name").clearable(true),
      ui.dialog(ui.text("Use your public name.")).label("Name guidelines").panelWidth(330)
    ).label("Edit profile").trailingIcon("lucide:arrow-right").panelWidth(440)
      .confirmDiscard().secondary("Cancel").primary(ui.button("Save").onClick(save))
  const projects = ["Design system", "Mobile app", "Website"]
  const matches = projects.filter(p => p.toLowerCase().includes(state.search.toLowerCase()))
  return ui.column(
    ui.grid(
      section("Buttons",
        ui.button("Create").icon("lucide:plus").variant("primary").size("lg").onClick(save),
        ui.button("Cancel").size("lg").onClick(() => state.saved = 0),
        ui.button("Delete").icon("lucide:trash").variant("danger").size("lg").onClick(() => state.saved = 0)),
      section("Inputs",
        ui.input("search").hint("Search projects…").clearable().onChange(() => state.project = 0),
        ui.input("draft").hint("Name"),
        matches.length ? ui.select("project").options(matches) : ui.text("No matching projects").color("muted")),
      section("Selection",
        ui.switch("updates").label("Notifications").color("mint"),
        ui.checkbox("checked").label("Send updates").color("mint"),
        ui.radio("delivery").options(["Instant", "Daily"]).color("mint")),
      section("Navigation",
        ui.segmented("layout").options(["Board", "List", "Calendar"]).color("accent"),
        profile),
      section("Feedback",
        ui.row(ui.badge("Success").color("mint"), ui.badge("Pending").color("accent"), ui.badge("Error").color("rose")).minWidth(68),
        ui.row(ui.slider("amount").color("accent").step(1),ui.text("{amount}%").align("end")).tracks(["1fr",50]),
        ui.text("Action completed").color("success").show("saved")),
      section("People",
        ui.row(ui.avatar("MK").color("accent"),ui.avatar("AV").color("blue"),ui.avatar("JT").color("mint")).minWidth(44),
        ui.select("assignee").options(["Unassigned", "Maya Kim", "Alex Vega", "Jordan Tran"]))
    ).columns({sm:1,md:2,lg:3}).gap(36),
    ui.divider(true),
    section("Control sizes",
      ui.row(["sm", "md", "lg"].map(size => ui.button("Add").icon("lucide:circle-plus").size(size).onClick(save))),
      ui.row(["filled","ghost","subtle"].map(name => ui.button(name).variant(name).onClick(save))))
  ).gap(28)
}
// @adria-main
  const {ui} = context
  return ui.page().title("Controls").preview(ui.column(
    ui.text("Controls").size("title"),
    ui.row(ui.badge("Success").color("mint"), ui.badge("In progress").color("accent")),
    ui.progress("72").color("accent")
  )).detail(Buttons(context))
}

export const defaults = {
  "draft": "Ada",
  "saved": 0,
  "search": "",
  "project": 0,
  "updates": 1,
  "checked": 1,
  "delivery": 0,
  "layout": 0,
  "amount": 72,
  "assignee": 0
}
