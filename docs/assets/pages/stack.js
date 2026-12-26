export default function Stack({ ui, state }) {
  return ui.stack(
    ui.ring("72").color("mint"),
    ui.text("72% complete").size("small"),
  )
}
