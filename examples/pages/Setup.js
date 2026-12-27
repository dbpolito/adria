export default function Setup({ ui, state, literal, route, go }) {
  return ui.wizard("step", [
    ["Workspace", ui.input("name").label("Name").required()],
    ["Teams", ui.tagsInput("tags", "tag")],
    ["Review", ui.text(literal(state.name + ": " + state.tags.join(", ")))]
  ], () => go(route.setup.ready))
}
