export default function Text({ ui, state }) {
  return ui.column(
    ui.text("Quarterly revenue").size("title"),
    ui.text("$48,300").size("display"),
    ui
      .text("Updated 12 minutes ago")
      .size("small")
      .color("muted"),
    ui
      .text("“Make the next step clear.”")
      .size("title")
      .weight("regular"),
  )
}
