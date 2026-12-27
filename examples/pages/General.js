export default function General({ ui, state }) {
  return ui.settings([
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
  ])
}
