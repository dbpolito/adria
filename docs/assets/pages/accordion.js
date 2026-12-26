export default function Accordion({ ui, state }) {
  return ui
    .accordion(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .bind("open")
    .label("Workspace")
}
