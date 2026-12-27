export default function Settings({ ui, state }) {
  const save = () => {
    state.saved = 1
  }
  return ui.page()
    .title("Settings")
    .color("amber")
    .preview(
      ui.column(
        ui.text("Settings").size("small").color("muted"),
        ui.text("{name}").size("display"),
        ui.text("Workspace preferences").size("small").color("amber"),
      ),
    )
    .detail(
      ui.sidebar(
        ui.settings([
          [
            "Workspace",
            ui.input("name").label("Display name"),
            ui.input("owner").label("Contact email").description("Billing notices go to this address."),
          ],
          [
            "Preferences",
            ui.segmented("week")
              .label("First day of the week")
              .options(["Monday", "Sunday"])
              .color("accent"),
            ui.switch("compact").label("Use a compact activity summary").color("accent"),
            state.compact
              ? ui.text("3 updates today").size("small").color("muted")
              : ui.feed([
                  ["09:12", "Board revised"],
                  ["10:28", "Review added"],
                  ["11:16", "Report published"],
                ]),
          ],
        ]),
        ui.settings([
          [
            "In-app notifications",
            ui.switch("reviews").label("Review requests").color("accent"),
            ui.switch("mentions").label("Direct mentions").color("accent"),
            ui.text("These preferences are local to this example.").size("small").color("muted"),
          ],
        ]),
        ui.column(
          ui.text("Profile").size("title"),
          ui.keyValue([
            ["Name", "{name}"],
            ["Email", "{owner}"],
          ]),
          ui.button("Confirm profile").key("confirm").onClick(save).variant("primary"),
          ui.status("Profile confirmed").show("saved").color("mint"),
        ),
      )
        .bind("tab")
        .options(["General", "Notifications", "Profile"])
        .color("accent"),
    )
}
