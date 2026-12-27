export default function Scatter({ ui, state }) {
  return ui
    .scatter([
      [10, 30],
      [25, 15],
      [32, 40],
      [48, 28],
    ])
    .bind("sample")
}

export const defaults = {
  "sample": 0
}
