export default function Table({ ui, state }) {
  return ui
    .table([
      ["Account", "Revenue", "Status"],
      ["Pine", "4200", "Paid"],
      ["Halo", "280", "Pending"],
      ["Lotus", "120", "Paid"],
    ])
    .options(["text", "usd", "status"])
    .bind("row")
    .sort("sort")
    .selection("checked")
    .page("page")
    .limit(2)
    .breakpoint(460)
}

export const defaults = {
  "row": 1,
  "sort": 0,
  "checked": "1",
  "page": 0
}
