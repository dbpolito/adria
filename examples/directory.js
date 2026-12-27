import CreateDirectory from "./migrations/CreateDirectory.js"
import SeedDirectory from "./seeders/SeedDirectory.js"
import Members from "./pages/Members.js"
import Member from "./pages/Member.js"

export default function Directory({ db, ui, state }) {
  db.migrate(CreateDirectory, SeedDirectory)
  return ui.routes("route", {
    members: { render: Members },
    member: { parent: "members", title: state.row ? "Edit member" : "Add member", render: Member }
  })
}
