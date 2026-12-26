export default function Card({ ui, state }) {
  return ui
    .card(
      ui.input("name"),
      ui
        .button("Save")
        .variant("primary")
        .onClick({ toast: "Saved" })
        .required(["name"]),
    )
    .label("Workspace")
}
