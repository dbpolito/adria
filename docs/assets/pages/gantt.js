export default function Gantt({ ui, state }) {
  return ui
    .gantt([
      [0, 12],
      [8, 26],
      [15, 32],
      [24, 40],
    ])
    .bind("sample")
}

export const defaults = {
  "sample": 0
}
