import Members from "./pages/Members.js"
import Member from "./pages/Member.js"

export default function Directory({ ui, state }) {
  return ui.routes("route",
    ui.route("members", Members).child(
      ui.route("member", Member).title(state.row ? "Edit member" : "Add member")
    )
  )
}

export const defaults = {
  "query": "",
  "draft": "",
  "route": "members",
  "row": 0,
  "member": 0,
  "checked": "",
  "sort": 0
}
