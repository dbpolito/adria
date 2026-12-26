export default function Diff({ ui, state }) {
  return ui.diff([
    ["-", "Old title"],
    ["+", "New title"],
  ])
}
