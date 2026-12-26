export default function Space({ ui, state }) {
  return ui.column(
    ui.text("Product").size("title"),
    ui.space(true),
    ui.text("Release notes").color("muted"),
  )
}
