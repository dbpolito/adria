export default function Input({ ui, state }) {
  return ui.column(
    ui.input("query").hint("Search accounts…"),
    ui
      .table([
        ["Account", "City"],
        ["Pine", "Oslo"],
        ["Halo", "Lima"],
      ])
      .filter("query"),
  )
}
