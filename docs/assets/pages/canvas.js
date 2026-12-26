export default function Canvas({ ui, state }) {
  return ui.canvas(
    ui.line([20, 80, 80, 20]).color("mint"),
    ui.circle([50, 50, 24]).color("lilac"),
  )
}
