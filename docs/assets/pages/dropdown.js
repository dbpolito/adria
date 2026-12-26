export default function Dropdown({ ui, state }) {
  return ui
    .dropdown(
      ui
        .button("Duplicate")
        .onClick({ toast: "Draft duplicated" }),
      ui
        .button("Archive")
        .onClick({ toast: "Draft archived" }),
    )
    .label("Draft actions")
}
