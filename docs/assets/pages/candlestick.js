export default function Candlestick({ ui, state }) {
  return ui
    .candlestick([
      [10, 28, 6, 20],
      [20, 36, 10, 14],
      [14, 40, 12, 36],
    ])
    .bind("sample")
}

export const defaults = {
  "sample": 0
}
