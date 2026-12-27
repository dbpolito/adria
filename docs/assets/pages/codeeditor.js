export default function CodeEditor({ ui, state }) {
  return ui.codeEditor("value")
}

export const defaults = {
  "value": "let total = 42"
}
