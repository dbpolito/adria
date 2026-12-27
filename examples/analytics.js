import Revenue from "./pages/Revenue.js"

export default function Analytics({ ui, state }) {
  return ui.page()
    .title("Revenue overview")
    .color("lilac")
    .preview(
      ui.column(
        ui.text("Revenue overview").size("small").color("muted"),
        ui.text("{pick:period,$48k,$94k,$198k}").size("display"),
        ui.text("{customers} companies").size("small").color("lilac"),
      ),
    )
    .detail(Revenue({ ui, state }))
}
