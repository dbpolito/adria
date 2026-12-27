export default function StackedBars({ ui, state }) {
  return ui
    .stackedBars([
      [12, 32, 20, 45, 38],
      [28, 18, 40, 26, 50],
    ])
    .bind("sample")
    .options(["Studio", "Pro"])
}

export const defaults = {
  "sample": 0
}
