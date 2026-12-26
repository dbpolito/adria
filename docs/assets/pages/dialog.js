export default function Dialog({ ui, state }) {
  return ui
    .dialog(
      ui.text(
        "Submit this draft for review? Your team will be notified.",
      ),
    )
    .label("Review draft")
    .title("Submit for review")
    .height(82)
    .actionsAlign("right")
    .secondary("Cancel")
    .primary(
      ui
        .button("Submit")
        .onClick({ toast: "Draft submitted" }),
    )
}
