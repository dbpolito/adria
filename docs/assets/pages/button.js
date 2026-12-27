export default function Button({ ui, state }) {
  return ui
    .button("Clicks: " + state.clicks)
    .key("count")
    .variant("primary")
    .onClick(() => (state.clicks = (state.clicks + 1) % 101))
}

export const defaults = {
  "clicks": 0
}
