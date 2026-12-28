export default function Grid({ ui, state }) {
  return ui
    .grid(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .columns({ sm: 1, md: 2, lg: 4 })
}
