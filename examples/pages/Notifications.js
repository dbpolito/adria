export default function Notifications({ ui }) {
  return ui.settings([
    [
      "In-app notifications",
      ui.switch("reviews").label("Review requests").color("accent"),
      ui.switch("mentions").label("Direct mentions").color("accent"),
      ui.text("These preferences are local to this example.").size("small").color("muted"),
    ],
  ])
}
