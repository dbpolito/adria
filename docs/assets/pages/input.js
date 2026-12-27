export default function Input({ ui, state }) {
  return ui.column(
    ui
      .input("query")
      .hint("Search accounts…")
      .description("Search by company or city."),
    ui
      .table([
        ["Account", "City"],
        ["Pine", "Oslo"],
        ["Halo", "Lima"],
      ])
      .filter("query"),
  )
}

export const defaults = {
  "query": ""
}
