export default function Callout({ ui, state }) {
  return ui.column(
    ui.callout("Changes stay on this device."),
    ui.callout("Two invoices need review.").tone("warning"),
    ui.callout("Enter a project name.").tone("error"),
    ui.callout("Report published.").tone("success"),
    ui
      .callout("Ready for review.")
      .tone("neutral")
      .label("Ana"),
    ui
      .callout("No results found")
      .tone("neutral")
      .align("center")
      .color("muted"),
  )
}
