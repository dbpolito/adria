export default function Number({ ui, state }) {
  return ui
    .number("value")
    .label("Team size")
    .min(1)
    .max(100)
    .suffix("seats")
    .description("Your plan includes 10 seats.")
    .error(
      state.value > 10
        ? "Choose 10 seats or fewer, or upgrade your plan."
        : "",
    )
}

export const defaults = {
  "value": 5
}
