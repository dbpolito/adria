import Sales from "./pages/Sales.js"

export default function Insights({ ui, state }) {
  const regions = ["All regions", "Americas", "Europe"]
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
  const source = ui.records("sales")
  const rows = state.region ? source.where("region", state.region) : source.rows
  const sum = (items, field) => items.reduce((total, item) => total + item[field], 0)
  const trend = months.map((month, i) => sum(rows.filter(row => row.month === i), "revenue"))
  const revenue = sum(rows, "revenue")
  const target = sum(rows, "target")
  return ui.page().title("Sales analytics").color("blue").preview(ui.column(
    ui.text("Sales analytics").size("title"),
    ui.text("$" + revenue + "k").size("display"),
    ui.sparkline(trend).color("blue")
  )).detail(Sales({ ui, state, regions, months, rows, revenue, target, trend }))
}
