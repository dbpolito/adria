export default function Card({ ui, state }) {
  return state.created
    ? ui
        .card(
          ui.text("Meridian").size("title"),
          ui
            .button("Remove project")
            .variant("danger")
            .confirm("Remove Meridian?")
            .key("remove-project")
            .onClick(() => (state.created = 0)),
        )
        .label("Projects")
    : ui.emptyState(
        "No projects yet",
        "Create a project to organize your tasks.",
        ui
          .button("Create project")
          .variant("primary")
          .key("create-project")
          .onClick(() => (state.created = 1)),
      )
}

export const defaults = {
  "created": 0
}
