export default function Column({ ui, state }) {
  return ui
    .column(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .gap(10)
}
