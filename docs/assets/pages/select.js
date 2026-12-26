export default function Select({ ui, state }) {
  return ui.select("team").options([
    { label: "Product", options: ["Design", "Engineering"] },
    { label: "Insights", options: ["Research", "Analytics"] },
  ])
}
