export default function Chart({ ui, state }) {
  return ui
    .chart([8, 15, 11, 23, 16, 32, 28, 40])
    .bind("sample")
    .height(180)
    .options(["Visitors"])
}

export const defaults = {
  "sample": 0
}
