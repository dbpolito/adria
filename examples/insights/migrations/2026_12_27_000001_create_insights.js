export default function CreateInsights({ schema }) {
  schema.create("sales", table => {
    table.id()
    table.integer("region")
    table.integer("month")
    table.integer("revenue")
    table.integer("target")
  })
}
