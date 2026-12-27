export default function Treemap({ ui, state }) {
  return ui
    .treemap([
      [50, 25],
      [30, 15],
      [20, 8],
    ])
    .bind("sample")
}

export const defaults = {
  "sample": 0
}
