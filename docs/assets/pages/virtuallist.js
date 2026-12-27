export default function VirtualList({ ui, state }) {
  return ui
    .virtualList([
      "Record 1",
      "Record 2",
      "Record 3",
      "Record 4",
      "Record 5",
      "Record 6",
      "Record 7",
      "Record 8",
      "Record 9",
      "Record 10",
      "Record 11",
      "Record 12",
    ])
    .page("offset")
    .limit(4)
}

export const defaults = {
  "offset": "0"
}
