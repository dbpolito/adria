export default function CreateDirectory({ schema, db }) {
  schema.create("people", table => {
    table.id()
    table.string("name")
    table.string("plan")
    table.string("status")
  })
  db.table("people").insert([
    {"id": 1, "name": "Ada", "plan": "Studio", "status": "Active"},
    {"id": 2, "name": "Grace", "plan": "Team", "status": "Trial"},
    {"id": 3, "name": "Lin", "plan": "Studio", "status": "Trial"}
  ])
}
