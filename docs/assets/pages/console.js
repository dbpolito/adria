export default function Console({ ui, state }) {
  return ui.console("query").bind("result")
}

export const defaults = {
  "query": "6 * 7",
  "result": ""
}
