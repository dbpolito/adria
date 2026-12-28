export default function Row({ ui, state }) {
  return ui
    .row(
      ui
        .button("Save")
        .variant("primary")
        .onClick({ toast: "Saved" }),
      ui
        .button("Cancel")
        .variant("subtle")
        .onClick({ toast: "Cancelled" }),
    )
    .minWidth(120)
    .tracks(["1fr", 108])
}
