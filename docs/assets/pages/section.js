export default function Section({ ui, state }) {
  return ui
    .section(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .label("Workspace")
}
