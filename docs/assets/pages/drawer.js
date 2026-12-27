export default function Drawer({ ui, state }) {
  return ui
    .drawer(
      ui
        .input("draft")
        .label("Project name")
        .description(
          "Use a short name your team will recognize.",
        ),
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

export const defaults = {
  "project": "Meridian",
  "draft": "Meridian"
}
