export default function Scroll({ ui, state }) {
  return ui
    .scroll(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .height(130)
}
