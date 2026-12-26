export default function Divider({ ui, state }) {
  return ui.column(
    ui.text("Product").size("title"),
    ui.divider(true),
    ui.text("Release notes").color("muted"),
  )
}
