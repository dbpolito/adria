export default function Sheet({ ui, state }) {
  return ui
    .sheet("cells")
    .options(["Item", "Units", "Cost"])
    .columns(3)
    .limit(2)
}
