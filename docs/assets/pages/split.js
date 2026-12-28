export default function Split({ ui, state }) {
  return ui
    .split(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .bind("ratio")
    .sidebarWidth(280)
}

export const defaults = {
  "ratio": 0
}
