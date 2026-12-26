export default function Sticky({ ui, state }) {
  return ui
    .sticky(
      ui.text("Teams").size("title"),
      ui.column(
        ui.text("Product").size("title"),
        ui.text("Release notes").color("muted"),
        ui.text("Product").size("title"),
        ui.text("Release notes").color("muted"),
        ui.text("Product").size("title"),
        ui.text("Release notes").color("muted"),
        ui.text("Product").size("title"),
        ui.text("Release notes").color("muted"),
      ),
    )
    .height(140)
}
