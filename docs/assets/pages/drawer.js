export default function Drawer({ ui, state }) {
  return ui
    .drawer(
      ui.input("draft").label("Project name"),
      ui
        .text("Use a short name your team will recognize.")
        .size("small")
        .color("muted"),
    )
    .label("Edit {project}")
    .title("Edit project")
    .dismissible(false)
    .actionsAlign("right")
    .secondary("Cancel")
    .primary(
      ui
        .button("Save")
        .required(["draft"])
        .onClick({ set: "project", to: "{draft}" }),
    )
}
