export default function Command({ ui, state }) {
  return ui
    .command("value")
    .options(["Design", "Engineering", "Research"])
    .bind("index")
}

export const defaults = {
  "value": "",
  "index": 0
}
