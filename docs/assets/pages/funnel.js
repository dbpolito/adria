export default function Funnel({ ui, state }) {
  return ui
    .funnel([
      [85, 0],
      [62, 0],
      [34, 0],
      [12, 0],
    ])
    .bind("sample")
}
