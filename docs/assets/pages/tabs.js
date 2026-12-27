export default function Tabs({ ui, state }) {
  return ui
    .tabs(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .bind("tab")
    .options(["Overview", "Updates"])
}

export const defaults = {
  "tab": 0
}
