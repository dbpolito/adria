export default function ContextMenu({ ui, state }) {
  return ui
    .contextMenu(
      ui.text("Review the draft"),
      ui
        .button("Save")
        .variant("primary")
        .onClick({ toast: "Saved" }),
    )
    .label("Review draft")
    .height(108)
}
