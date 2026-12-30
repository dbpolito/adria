export default function Costs({ui, query, tools, state}) {
  const costs = query("costs", () => tools.kool.project_costs({}))
  return ui.page().title("Project costs").detail(ui.column(
    ui.input("filter").label("Filter projects").clearable(),
    ui.button("Refresh").key("refresh").onClick(() => costs.refresh()),
    ui.queryView(costs, rows => ui.resourceTable(
      rows.filter(row => row.project.toLowerCase().includes(state.filter.toLowerCase()))
        .map(row => ({project: row.project, cost: ui.formatCents(row.cents)})),
      [ui.tableColumn("project").label("Project"), ui.tableColumn("cost").label("Monthly cost")],
      {breakpoint: 480}
    ))
  ))
}
export const defaults = {"filter":""}
