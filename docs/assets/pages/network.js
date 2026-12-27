export default function Network({ ui, state }) {
  return ui
    .network([
      [10, 18, 1],
      [22, 35, 2],
      [32, 8, 0],
    ])
    .bind("sample")
}

export const defaults = {
  "sample": 0
}
