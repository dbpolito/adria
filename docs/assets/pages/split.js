export default function Split({ ui, state }) {
  return ui
    .split(
      ui.text("Product").size("title"),
      ui.text("Release notes").color("muted"),
    )
    .bind("ratio")
}

export const defaults = {
  "ratio": 40
}
