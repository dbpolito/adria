export default function Console({ ui, state }) {
  return ui.console("query").bind("result")
}
