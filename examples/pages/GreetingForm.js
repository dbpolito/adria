export default function GreetingForm({ ui, state, initialState, literal }) {
  const greet = () => {
    const name = Array.from(state.name.trim()).slice(0, 80).join("")
    state.greeting = "Hello, " + (name || "friend") + "!"
  }

  return ui.column(
    ui.text(literal(state.greeting)).size("title"),
    ui.input("name").hint("Your name").onSubmit(greet),
    ui.row(
      ui.button("Greet").color("accent").onClick(greet),
      ui.button("Reset").onClick(() => {
        state.name = initialState.name
        state.greeting = initialState.greeting
      }),
    ).gap(8),
  ).gap(12)
}
