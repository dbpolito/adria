export default function Analytics({ ui, state }) {
  const series = state.periods[state.period]
  const last = series[0][series[0].length - 1]
  const previous = series[1][series[1].length - 1]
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
    .detail(
      ui.column(
        ui.row(
          ui.segmented("period").options(["3 mo", "6 mo", "1 yr"]).color("accent"),
          ui.link("View companies").bind("customers").align("end").color("muted"),
        ),
        ui.dashboard(
          [
            ui.kpi("$" + last + "k")
              .label("Revenue")
              .pad(0),
            ui.kpi("+" + Math.round(100 * (last / previous - 1)) + "%")
              .label("Growth")
              .color("mint")
              .pad(0),
            ui.kpi("{customers}").label("Companies").pad(0),
          ],
          ui.card(
            ui.multiLine(series)
              .bind("sample")
              .options(["Current · $k", "Previous · $k"])
              .height(180),
          ).label("Revenue by period"),
          ui.row(
            ui.section(
              ui.bars(state.channels[state.period]).color("accent").height(104),
              ui.text("Direct   /   Referral   /   Search   /   Partners")
                .size("small")
                .color("muted"),
            ).label("Acquisition"),
            ui.section(
              ui.keyValue([
                ["Subscription", "68%"],
                ["Services", "24%"],
                ["Other", "8%"],
              ]),
            ).label("Revenue mix"),
          ),
        ),
      ).gap(22),
    )
}
