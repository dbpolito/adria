export default function JsonViewer({ ui, state }) {
  return ui.jsonViewer("state").bind("open")
}

export const defaults = {
  "open": 1,
  "team": "Studio"
}
