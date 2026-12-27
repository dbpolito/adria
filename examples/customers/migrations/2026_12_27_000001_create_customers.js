export default function CreateCustomers({ schema, db }) {
  schema.create("accounts", table => {
    table.id()
    table.string("name").unique()
    table.string("owner")
    table.integer("amount")
    table.string("stage")
  })
  db.table("accounts").insert([
    {"id": 1, "name": "Arbor Studio", "owner": "Maya Chen", "amount": 18400, "stage": "Active"},
    {"id": 2, "name": "Northwind", "owner": "Eli Park", "amount": 9600, "stage": "Trial"},
    {"id": 3, "name": "Forma", "owner": "Rae Ellis", "amount": 22000, "stage": "Active"},
    {"id": 4, "name": "Parallel", "owner": "Maya Chen", "amount": 6700, "stage": "Pending"},
    {"id": 5, "name": "Daylight", "owner": "Eli Park", "amount": 14200, "stage": "Active"},
    {"id": 6, "name": "Bureau", "owner": "Rae Ellis", "amount": 8500, "stage": "Active"},
    {"id": 7, "name": "Sora", "owner": "Maya Chen", "amount": 6300, "stage": "Trial"},
    {"id": 8, "name": "Octave", "owner": "Eli Park", "amount": 12100, "stage": "Pending"}
  ])
}
