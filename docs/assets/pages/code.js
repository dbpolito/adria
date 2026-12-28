export default function Code({ ui, state }) {
  return ui.code("const total = hours * rate").copyable(true)
}
