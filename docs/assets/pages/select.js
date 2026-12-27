export default function Select({ ui, state }) {
  return ui
    .select("team")
    .description("Choose the team that owns this project.")
    .options([
      {
        label: "Product",
        options: ["Design", "Engineering"],
      },
      {
        label: "Insights",
        options: ["Research", "Analytics"],
      },
    ])
}

export const defaults = {
  "team": 1
}
