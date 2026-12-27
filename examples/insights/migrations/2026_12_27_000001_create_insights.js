export default function CreateInsights({ schema, db }) {
  schema.create("sales", table => {
    table.id()
    table.integer("region")
    table.integer("month")
    table.integer("revenue")
    table.integer("target")
  })
  db.table("sales").insert([
    {"id": 1, "region": 1, "month": 0, "revenue": 19, "target": 22},
    {"id": 2, "region": 2, "month": 0, "revenue": 12, "target": 16},
    {"id": 3, "region": 1, "month": 1, "revenue": 24, "target": 23},
    {"id": 4, "region": 2, "month": 1, "revenue": 21, "target": 17},
    {"id": 5, "region": 1, "month": 2, "revenue": 21, "target": 24},
    {"id": 6, "region": 2, "month": 2, "revenue": 17, "target": 18},
    {"id": 7, "region": 1, "month": 3, "revenue": 35, "target": 25},
    {"id": 8, "region": 2, "month": 3, "revenue": 25, "target": 19},
    {"id": 9, "region": 1, "month": 4, "revenue": 28, "target": 26},
    {"id": 10, "region": 2, "month": 4, "revenue": 24, "target": 20},
    {"id": 11, "region": 1, "month": 5, "revenue": 41, "target": 27},
    {"id": 12, "region": 2, "month": 5, "revenue": 32, "target": 21}
  ])
}
