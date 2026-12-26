export default function Badge({ ui, state }) {
  return ui
    .badge("Beta")
    .color("mint")
    .onHover(
      ui
        .popover(
          ui.text("Early access").weight("medium"),
          ui
            .text("Available to invited teams.")
            .color("muted"),
        )
        .height(88),
    )
}
