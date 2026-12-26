export default function Number({ ui, state }) {
  return ui
    .number("value")
    .label("Seats")
    .onSubmit({ toast: "Accepted" })
}
