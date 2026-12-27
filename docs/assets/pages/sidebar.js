export default function Sidebar({ ui, state }) {
  return ui
    .sidebar(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .bind("tab")
    .options(["Overview", "Updates"])
}

export const defaults = {
  "tab": 0
}
