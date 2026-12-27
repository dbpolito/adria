import CreateInsights from "./migrations/CreateInsights.js"
import SeedInsights from "./seeders/SeedInsights.js"
import Sales from "./pages/Sales.js"

export default function Insights({ db, ui, state }) {
  db.migrate(CreateInsights, SeedInsights)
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
