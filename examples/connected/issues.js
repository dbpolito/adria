export default function Issues({ui, tools, query}) {
  const issues = query("open", async () => {
    const rows = await tools.github.issues({state: "open", per_page: 20})
    return rows.map(row => ({number: String(row.number), title: row.title}))
  })

  return ui.column(
    ui.button("Refresh").onClick(() => issues.refresh()),
    ui.resourceTable(issues, [
      ui.tableColumn("number").label("#"),
      ui.tableColumn("title").label("Open issues and pull requests")
    ])
  )
}
