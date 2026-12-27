export default function CreateCRM({ schema, db }) {
  schema.create("companies", table => {
    table.string("id")
    table.string("name").unique()
    table.integer("amount")
    table.string("stage")
  })
  schema.create("contacts", table => {
    table.string("id")
    table.string("company").references("companies")
    table.string("name")
    table.string("email")
  })
  db.table("companies").insert([
    {"id": "co1", "name": "Northwind", "amount": 18000, "stage": "Active"},
    {"id": "co2", "name": "Paper Mill", "amount": 9600, "stage": "Trial"},
    {"id": "co3", "name": "Linden", "amount": 4800, "stage": "Pending"},
    {"id": "co4", "name": "Atlas", "amount": 24000, "stage": "Active"},
    {"id": "co5", "name": "Alpine", "amount": 3600, "stage": "Trial"},
    {"id": "co6", "name": "Estuary", "amount": 8000, "stage": "Pending"}
  ])
  db.table("contacts").insert([
    {"id": "p1", "company": "co1", "name": "Ari Lee", "email": "ari@example.org"},
    {"id": "p2", "company": "co2", "name": "Sam Fox", "email": "sam@example.org"}
  ])
}
