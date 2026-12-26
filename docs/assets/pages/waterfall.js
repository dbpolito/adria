export default function Waterfall({ ui, state }) {
  return ui
    .waterfall([
      [15, 0],
      [10, 0],
      [0, 8],
      [12, 0],
    ])
    .bind("sample")
}
