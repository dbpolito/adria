export default function Insights({ db, ui, state }) {
// @adria-page Sales
function Sales({ ui, state, regions, months, rows, revenue, target, trend }) {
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
// @adria-page migrations/2026_12_27_000001_create_insights auto
function CreateInsights({ schema }) {
  schema.create("sales", table => {
    table.id()
    table.integer("region")
    table.integer("month")
    table.integer("revenue")
    table.integer("target")
  })
}
// @adria-page seeders/2026_12_27_000001_create_insights auto
function SeedInsights() {
  return {
    sales: [
      {"id": 1, "region": 1, "month": 0, "revenue": 19, "target": 22},
      {"id": 2, "region": 2, "month": 0, "revenue": 12, "target": 16},
      {"id": 3, "region": 1, "month": 1, "revenue": 24, "target": 23},
      {"id": 4, "region": 2, "month": 1, "revenue": 21, "target": 17},
      {"id": 5, "region": 1, "month": 2, "revenue": 21, "target": 24},
      {"id": 6, "region": 2, "month": 2, "revenue": 17, "target": 18},
      {"id": 7, "region": 1, "month": 3, "revenue": 35, "target": 25},
      {"id": 8, "region": 2, "month": 3, "revenue": 25, "target": 19},
      {"id": 9, "region": 1, "month": 4, "revenue": 28, "target": 26},
      {"id": 10, "region": 2, "month": 4, "revenue": 24, "target": 20},
      {"id": 11, "region": 1, "month": 5, "revenue": 41, "target": 27},
      {"id": 12, "region": 2, "month": 5, "revenue": 32, "target": 21}
    ],
  }
}
// @adria-main
  const regions = ["All regions", "Americas", "Europe"]
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
  const source = db.table("sales")
  const sales = state.region ? source.where("region", state.region) : source
  const rows = sales.orderBy("month").get()
  const sum = (items, field) => items.reduce((total, item) => total + item[field], 0)
  const trend = months.map((month, i) => sum(rows.filter(row => row.month === i), "revenue"))
  const revenue = sales.sum("revenue")
  const target = sales.sum("target")
  return ui.page().title("Sales analytics").color("blue").preview(ui.column(
    ui.text("Sales analytics").size("title"),
    ui.text("$" + revenue + "k").size("display"),
    ui.sparkline(trend).color("blue")
  )).detail(Sales({ ui, state, regions, months, rows, revenue, target, trend }))
}
