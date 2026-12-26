export default function HoverCard({ ui, state }) {
  return ui
    .hoverCard(
      ui.text("Review the draft"),
      ui
        .button("Save")
        .variant("primary")
        .onClick({ toast: "Saved" }),
    )
    .label("Review draft")
    .height(104)
}
