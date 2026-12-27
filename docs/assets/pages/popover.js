export default function Popover({ ui, state }) {
  return ui
    .popover(
      ui.text("Rename report").size("title"),
      ui.input("reportName").hint("Report name"),
      ui
        .button("Save")
        .variant("primary")
        .onClick({ toast: "Saved" }),
    )
    .label("Report options")
    .height(160)
}

export const defaults = {
  "reportName": "December sales"
}
