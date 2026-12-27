export default function RichText({ ui, state }) {
  return ui.richText("value")
}

export const defaults = {
  "value": "**Project** notes"
}
