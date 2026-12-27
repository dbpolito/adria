import DocsSearch from "./pages/DocsSearch.js"

export default function Learn({ ui, state, literal, query, tools }) {
  const live = !!tools?.learn?.microsoft_docs_search
  const term = state.topic
  function excerpt(content) {
    const text = content.split("\n").filter(line => line && !line.startsWith("#")).join(" ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*`]/g, "").trim()
    if (text.length <= 220) return text
    const end = text.lastIndexOf(" ", 220)
    return text.slice(0, end > 160 ? end : 220) + "…"
  }
  const results = live && term ? query("docs:" + term, async () => {
    const response = await tools.learn.microsoft_docs_search({ query: term })
    return response.results.slice(0, 6).map(item => ({
      title: item.title,
      url: item.contentUrl,
      summary: excerpt(item.content)
    }))
  }) : null

  return ui.page().title("Microsoft Learn").color("blue").preview(ui.column(
    ui.badge(live ? "MCP" : "Sample").icon("book-open").color("blue"),
    ui.text("Search the docs").size("title"),
    ui.text("Azure, .NET and Power BI").color("muted")
  )).detail(DocsSearch({ ui, state, literal, live, results }))
}

export const defaults = {
  "search": "",
  "topic": "",
  "source": ""
}
