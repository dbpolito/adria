export default function Sales({ ui, state, regions, months, rows, revenue, target, trend }) {
  const metric = ui.component(({ title, value, color }) =>
    ui.card(ui.text(title).color("muted").size("small"), ui.text(value).size("title").color(color)).gap(6).pad(14))
  return ui.column(
    ui.row(ui.text("Sales performance").size("title"), ui.select("region").options(regions).onChange(() => state.page = 0)),
    ui.grid(
      metric({ title: "Revenue", value: "$" + revenue + "k", color: "ink" }),
      metric({ title: "Target", value: "$" + target + "k", color: "ink" }),
      metric({ title: "Attainment", value: Math.round(revenue * 100 / target) + "%", color: revenue >= target ? "success" : "warning" })
    ).columns(3).minWidth(98),
    ui.card(
      ui.row(ui.text("Monthly revenue · $k").weight("medium"), ui.segmented("chart").options(["Bars", "Line"])),
      (state.chart ? ui.chart(trend) : ui.bars(trend)).height(120).color("accent"),
      ui.row(months.map(month => ui.text(month).size("small").align("center").color("muted"))).minWidth(40)
    ).pad(16),
    ui.resourceTable(rows, [
      ui.tableColumn("month").label("Month").value(row => months[row.month]),
      ui.tableColumn("region").label("Region").value(row => regions[row.region]),
      ui.tableColumn("revenue").label("Sales ($k)").format("number"),
      ui.tableColumn("target").label("Goal ($k)").format("number")
    ], { sort: "sort", page: "page", limit: 4 })
  ).gap(16)
}
