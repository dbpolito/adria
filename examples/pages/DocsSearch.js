export default function DocsSearch({ ui, state, literal, live, results }) {
  const topics = [
    { title: "Azure Functions", summary: "Build event-driven apps with serverless functions.", url: "https://learn.microsoft.com/azure/azure-functions/" },
    { title: ".NET", summary: "Create applications for the web, desktop and mobile devices.", url: "https://learn.microsoft.com/dotnet/" },
    { title: "Power BI", summary: "Connect data sources and build interactive reports.", url: "https://learn.microsoft.com/power-bi/" }
  ]
  function submit() {
    const text = state.search.trim().slice(0, 200)
    if (text === state.topic && results) results.refresh()
    state.topic = text
    state.source = ""
  }
  const matches = topics.filter(item => item.title.toLowerCase().includes(state.topic.toLowerCase()))
  const rows = results ? results.data : matches
  function body() {
    if (!state.topic) return ui.column(
      ui.text("Try a topic").weight("medium"),
      ui.buttonGroup(topics.map(item =>
        ui.button(item.title).onClick(() => { state.search = item.title; submit() })
      ))
    )
    if (results?.loading) return ui.column(ui.text("Searching Microsoft Learn…"), ui.skeleton(true))
    if (results?.error) return ui.column(
      ui.callout("Microsoft Learn is unavailable. Check your connection and try again.").tone("error"),
      ui.button("Retry").onClick(() => results.refresh())
    )
    if (!rows.length) return ui.text("No matches. Try a different topic.").color("muted")
    return ui.column(rows.map(item => ui.card(
      ui.text(literal(item.title)).weight("medium"),
      ui.text(literal(item.summary)).color("muted"),
      ui.button("Article URL").icon("link").variant("ghost").onClick(() => { state.source = item.url })
    ).gap(8)))
  }
  return ui.column(
    ui.row(ui.text("Microsoft Learn").size("title"), ui.badge(live ? "MCP" : "Sample").color("blue")),
    ui.text(live ? "Search sends your query to Microsoft Learn." : "Search three sample topics. Live MCP search is available in the desktop showcase.").color("muted"),
    ui.row(
      ui.input("search").hint("Search documentation").clearable().onSubmit(submit),
      ui.button("Search").key("search-docs").icon("search").variant("filled").onClick(submit)
    ),
    ...(state.source ? [ui.input("source").label("Article URL").readOnly().copyable()] : []),
    body()
  ).gap(14)
}
