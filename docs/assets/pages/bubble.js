export default function Bubble({ ui, state }) {
  return ui
    .bubble([
      [10, 30, 12],
      [25, 15, 25],
      [32, 40, 8],
      [48, 28, 16],
    ])
    .bind("sample")
}

export const defaults = {
  "sample": 0
}
