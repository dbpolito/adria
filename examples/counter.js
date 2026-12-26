export default function Counter({ ui, state, initialState }) {
  return ui.column(
    ui.text("Counter").size("title"),
    ui.text(state.count).size("display"),
    ui.button("Increment")
      .variant("primary")
      .onClick(() => (state.count = Math.min(100, state.count + 1))),
    ui.button("Reset").variant("subtle").onClick(() => (state.count = initialState.count)),
  )
}
