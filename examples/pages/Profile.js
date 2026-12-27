export default function Profile({ ui, state }) {
  return ui.column(
    ui.text("Profile").size("title"),
    ui.keyValue([
      ["Name", "{name}"],
      ["Email", "{owner}"],
    ]),
    ui.button("Confirm profile").key("confirm").onClick(() => state.saved = 1).variant("primary"),
    ui.status("Profile confirmed").show("saved").color("mint"),
  )
}
