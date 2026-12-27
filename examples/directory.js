import Members from "./pages/Members.js"
import Member from "./pages/Member.js"

export default function Directory({ ui, state }) {
  return ui.routes("route", {
    members: { render: Members },
    member: { parent: "members", title: state.row ? "Edit member" : "Add member", render: Member }
  })
}
