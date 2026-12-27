export default function Accordion({ ui, state }) {
  return ui.accordionGroup(
    ui
      .accordion(
        ui
          .text(
            "Open Settings, choose Members, then select Invite.",
          )
          .color("muted"),
      )
      .label("How do I invite a teammate?")
      .bind("invites"),
    ui
      .accordion(
        ui
          .text(
            "Owners and admins can change roles in Members.",
          )
          .color("muted"),
      )
      .label("Who can change a member’s role?")
      .bind("roles"),
    ui
      .accordion(
        ui
          .text(
            "Yes. Choose Guest and select the projects to share.",
          )
          .color("muted"),
      )
      .label("Can I limit access to one project?")
      .bind("access"),
  )
}

export const defaults = {
  "invites": 1,
  "roles": 0,
  "access": 0
}
