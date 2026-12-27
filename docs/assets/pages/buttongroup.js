export default function ButtonGroup({ ui, state }) {
  return ui.buttonGroup(
    ui
      .button("Save")
      .variant("primary")
      .onClick({ toast: "Saved" }),
    ui
      .button("Preview")
      .variant("filled")
      .onClick({ toast: "Preview opened" }),
    ui
      .dropdown(
        ui
          .button("Duplicate")
          .onClick({ toast: "Draft duplicated" }),
        ui
          .button("Archive")
          .onClick({ toast: "Draft archived" }),
      )
      .label("More"),
  )
}
