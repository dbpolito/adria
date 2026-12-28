// Standalone examples for the JavaScript helpers. Shared by MCP, the CLI
// and the website; each example is validated by the real authoring worker.
const board=`ui.scroll(state.lists.map(list =>
    ui.sortable(list.items.map(title => ({title})), row => ui.card(ui.text(row.title)).pad(10))
      .virtual(["title"]).onItemClick(item => ui.drawer(ui.text(literal(item.title))).title("Details").secondary("Close"))
      .id(list.id).group("jobs").header(ui.text(literal(list.id)))
      .itemHeight(64).onMove(({source, from, target, to}) => {
        const items = id => state.lists.find(l => l.id === id).items
        ui.moveItem(items(source), from, items(target), to)
      })
  )).horizontal().width(260).fillHeight().key("jobs")
    .onColumnMove(({from, to}) => ui.moveItem(state.lists, from, state.lists, to))`
const zones=`ui.scroll(["inbox", "done"].map(id =>
    ui.dropZone(id, state[id].map(job =>
      ui.draggable(job, ui.card(ui.text(literal(job))).pad(10))
    )).group("work").header(ui.text(id))
      .onDrop(({item, source, from, target, to}) => {
        state[source].splice(from, 1)
        state[target].splice(to, 0, item)
      })
  )).horizontal().width(220).height(240).key("work")`
const route=`ui.routes("screen",
    ui.route("home", ({go}) => ui.button("Open").onClick(() => go("home.details")))
      .child(ui.route("details", ({back}) => ui.button("Back").onClick(back)))
  )`
const table=`ui.resourceTable(state.rows, [
    ui.tableColumn("name").label("Name").width(180),
    ui.tableColumn("status").label("State").badge("mint")
  ])`
const rows={rows:[{id:1,name:"Lee",status:"Active"}]}
const movement="Within one horizontal scroll, lists with the same nonempty group accept cross-column drops. The destination onDrop takes precedence over the source onMove. Update your data in the callback: source and target are list IDs, from and to are zero-based positions, with to measured after removal. For external writes require a granted tool and confirmMove on the board."

// Arguments, behavior, example expression, initial bindings.
export const helpers={
  formGrid:["...fields","Responsive grid of two fields per row when each fits 200 points. Override with .columns(1–6) and .minWidth(points). Put actions in a separate buttonGroup below the grid.",`ui.form(ui.formGrid(ui.input("name").label("Name").required(), ui.input("email").label("Email").email()), ui.buttonGroup(ui.button("Save").submit())).onSubmit(()=>state.saved=state.name)`,{name:"",email:"",saved:""}],
  toolbar:["title, ...actions","Place a string, text or badge on the left and compact buttons on the right. Wrap on narrow screens. Use literal for external titles.",`ui.toolbar(ui.badge("8 tickets"), ui.button("Refresh").onClick(()=>state.count++))`,{count:0}],
  queryView:["result, render, empty = \"No records\"","Pass a query result or null for a missing connection. Shows loading, an error with Retry (result.refresh), or empty text/component for null data and empty arrays. Calls render(data) for populated results, including cached data during refresh. Extract arrays in the loader. Use granted reads only.",`ui.queryView({data:state.rows}, rows=>ui.column(rows.map(row=>ui.text(literal(row.name)))), "No customers")`,rows],
  toCents:["price, quantity = \"1\"","Money calculation: parse a nonnegative decimal price (up to two places) and multiply by optional fractional quantity (up to six places). Returns integer cents rounded half up, or null for invalid input or unsafe totals. Prefer decimal strings, at most 24 characters each. Zero is valid.",`ui.text(ui.formatCents(ui.toCents("19.98", "1.5")))`],
  percentCents:["cents, percent","Compute tax or discount on nonnegative safe integer cents. Percent is a nonnegative decimal with up to six places and 24 characters, e.g. \"8.25\". Round half up to integer cents; invalid or unsafe results return null.",`ui.text(ui.formatCents(ui.percentCents(200, "8.25")))`],
  formatCents:["cents, symbol = \"$\"","Format signed safe integer cents as a string with two decimal places. Invalid input throws; check toCents and percentCents for null first.",`ui.text(ui.formatCents(2997))`],
  moveItem:["source, from, target, to","Move one item between arrays in an action and return it. For reordering pass the same array twice. Indices are zero-based after removal.",`ui.button("Move first to end").onClick(() => ui.moveItem(state.jobs, 0, state.jobs, state.jobs.length - 1))`,{jobs:["Plan","Build"]}],
  sortable:["items, render","Render fixed-height rows with render(item, index). For large lists use .virtual([\"title\"]) with a single template per column. Pass fields directly to ui.text, ui.badge or ui.avatar; compute derived strings before building the list. Use .onItemClick((item,index)=>...) for actual records. Drag headers with .onColumnMove on the horizontal scroll. "+movement+" For the compact bound form ui.sortable(\"tasks\").bind(\"columns\"), see ui.kanban.",board,
    {lists:[{id:"Inbox",items:["Read brief","Plan launch"]},{id:"Done",items:[]}]}],
  draggable:["item, component","Wrap a record and its view for use inside ui.dropZone. "+movement,zones,{inbox:["Review"],done:[]}],
  dropZone:["id, ...children","Accept ui.draggable children or an array. An empty zone can receive drops. "+movement,zones,{inbox:["Review"],done:[]}],
  component:["render","Create a reusable function. The renderer receives props and the page context.",`ui.component(({name}, {ui}) => ui.text(name))({name:"Sam"})`],
  records:["field","Access a state array through .rows and record methods. IDs must be unique strings or integers. Mutate in callbacks.",`ui.text(ui.records("rows").get(1).name)`,rows],
  accordionGroup:["...accordions","Stack accordion components separated by dividers.",`ui.accordionGroup(ui.accordion(ui.text("Details")).label("Order").bind("open"))`,{open:1}],
  emptyState:["title, description, ...actions","Center a title, optional description and actions inside a card.",`ui.emptyState("No orders", "Orders will appear here.")`],
  form:["...children","Connect validated fields to Return and buttons marked submit.",`ui.form(ui.input("name").required(), ui.button("Save").submit())
    .onSubmit(() => state.saved = state.name)`,{name:"",saved:""}],
  decimal:["field, digits = 2","Use a string binding for a fixed-precision number input.",`ui.decimal("price", 2).label("Price")`,{price:"19.90"}],
  breadcrumbs:["...items","Separate strings or components with chevrons.",`ui.breadcrumbs("Team", "Projects")`],
  kbd:["keys","Display a shortcut as a small badge.",`ui.kbd("Ctrl+K")`],
  descriptionList:["rows","Display an object or an array of string pairs as key-value rows.",`ui.descriptionList({Owner:"Anita", Status:"Active"})`],
  avatarGroup:["names","Display initials for a list of names.",`ui.avatarGroup(["Lee Wu", "Ana Silva"])`],
  tree:["items","Use label, bind and children for branches. Leaves take label or content.",`ui.tree([{label:"Projects", bind:"open", children:[{label:"Launch"}]}])`,{open:1}],
  panels:["binding, left, right","Split two panels using a numeric percentage binding.",`ui.panels("split", ui.text("List"), ui.text("Detail"))`,{split:40}],
  verticalTabs:["binding, pages","Switch between named views using a zero-based numeric binding.",`ui.verticalTabs("tab", {Home:ui.text("Home"), Team:ui.text("Team")})`,{tab:0}],
  notifications:["rows, ...actions","Show a feed of string pairs or an empty state. This does not send notifications.",`ui.notifications([["Ana", "Reviewed the draft"]])`],
  wizard:["binding, steps, finish","Use a zero-based step index and pairs of titles and components. Finish runs after validation.",`ui.wizard("step", [["Name",ui.input("name").required()],["Review",ui.text("{name}")]], () => state.saved = 1)`,{step:0,name:"",saved:0}],
  repeater:["rows, render, add","Render editable rows with move-up and remove controls. The add callback appends a row.",`ui.repeater(state.items, item => ui.text(literal(item)), () => state.items.push("New"))`,{items:["First"]}],
  tagsInput:["field, draft","Add or remove strings using an array binding and a string draft.",`ui.tagsInput("tags", "draft")`,{tags:["Design"],draft:""}],
  commandPalette:["query, commands","Filter pairs of command names and callbacks. Return runs the first match.",`ui.commandPalette("query", [["Clear", () => state.query = ""]])`,{query:""}],
  resourceTable:["rows, columns, options = {}","Accept an array, query result or database builder and up to eight column definitions. Pass bindings and rowActions or bulkActions in options.",table,rows],
  tableColumn:["field","Define a resourceTable column. The value callback receives the source record.",table,rows],
  pages:["root","Render the active branch of a page tree. Each active child needs when, title, back and render.",`ui.pages({render:() => ui.text("Home")})`],
  routes:["field, ...roots","Bind a string route to named pages. Navigate inside callbacks using go and back.",route,{screen:"home"}],
  route:["name, render","Define a page for ui.routes. Use child to nest more route definitions.",route,{screen:"home"}],
  searchSelect:["query, selection, search","Return up to 20 visible [id, label] pairs from the search function.",`ui.searchSelect("query", "picked", q => [["a","Ana"],["b","Ben"]].filter(pair => pair[1].includes(q)))`,{query:"",picked:""}],
  notice:["message, undo, progress","Display an inline message with optional undo callback and percentage.",`ui.notice("Saved", () => state.saved = 0, 100)`,{saved:1}],
  datePresets:["binding, items","Assign a preset value using [title, value] pairs.",`ui.datePresets("day", [["Launch","2026-12-01"]])`,{day:""}],
  dashboard:["metrics, ...sections","Place a row of metrics above the remaining sections.",`ui.dashboard([ui.kpi("42").label("Orders")], ui.text("This week"))`],
  responsive:["minimum, ...children","Wrap a row when each child would get less than the minimum width.",`ui.responsive(180, ui.text("Left"), ui.text("Right"))`],
  resourceList:["filters, grid, ...footer","Place a filter toolbar above a grid with optional footer nodes.",`ui.resourceList([ui.input("query")], ui.table([["Name"],["Lee"]]).filter("query"))`,{query:""}],
  resourceDetail:["title, properties, related","Combine a heading, key-value pairs and a related component.",`ui.resourceDetail("Team", [["Lead","Ana"]], ui.text("Projects"))`],
  settings:["groups","Each group is an array containing a label followed by components.",`ui.settings([["Account",ui.input("name").label("Name")]])`,{name:""}],
  masterDetail:["list, body, bind","Place a list and detail view in a resizable split.",`ui.masterDetail(ui.text("Projects"), ui.text("Launch"), "split")`,{split:40}],
  editor:["actions, document, inspector, bind","Place a toolbar above a resizable document and inspector.",`ui.editor([ui.text("Edit")], ui.textarea("draft"), ui.text("Inspector"), "split")`,{draft:"",split:60}],
  workspace:["bind, pages","Build a sidebar from a named object of views with a numeric selection binding.",`ui.workspace("tab", {Inbox:ui.text("Inbox"), Sent:ui.text("Sent")})`,{tab:0}]
}
