export default function Heatmap({ ui, state }) {
  return ui
    .heatmap([8, 15, 11, 23, 16, 32, 28, 40])
    .columns(4)
    .color("mint")
}
