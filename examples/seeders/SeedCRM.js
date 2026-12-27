export default function SeedCRM() {
  return {
    companies: [
      {"id": "co1", "name": "Northwind", "amount": 18000, "stage": 1},
      {"id": "co2", "name": "Paper Mill", "amount": 9600, "stage": 0},
      {"id": "co3", "name": "Linden", "amount": 4800, "stage": 2},
      {"id": "co4", "name": "Atlas", "amount": 24000, "stage": 1},
      {"id": "co5", "name": "Alpine", "amount": 3600, "stage": 0},
      {"id": "co6", "name": "Estuary", "amount": 8000, "stage": 2}
    ],
    contacts: [
      {"id": "p1", "company": "co1", "name": "Ari Lee", "email": "ari@example.org"},
      {"id": "p2", "company": "co2", "name": "Sam Fox", "email": "sam@example.org"}
    ],
  }
}
