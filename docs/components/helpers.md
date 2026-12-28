# JavaScript helpers

These examples are also available through `adria guide ui.NAME` and MCP `describe_component`.
See [the layout guide](../scripting.md#psychoscript-page-functions-reusable-layouts-scrollable-panels-and-sortable-lists) for how to combine scrolling and drag-and-drop.

## fromCSV

`ui.fromCSV(text)`

Parse up to 32768 characters of comma-separated text into 1–101 equal rows of 1–32 strings, including the header. Malformed input throws. Validate fields before saving.

```js
export default function FromCSVExample({ui, state, literal}) {
  return ui.table(ui.fromCSV("Name,ID\nLee,001"))
}
```

## toCSV

`ui.toCSV(rows)`

Encode 1–101 equal rows of 1–32 strings or finite numbers as quoted CSV text with CRLF separators. Invalid input throws. Spreadsheet formulas are preserved; import untrusted data as text.

```js
export default function ToCSVExample({ui, state, literal}) {
  return ui.text(ui.toCSV([["Name","ID"],["Lee","001"]]))
}
```

## tokens

`ui.tokens()`

Return a fresh set of semantic color, type and spacing tokens. Use space.xs/sm/md/lg/xl, type.caption/body/heading/hero or color.primary/secondary/positive/negative/warning/text.

```js
export default function TokensExample({ui, state, literal}) {
  return ui.text("Saved").color(ui.tokens().color.positive)
}
```

## container

`ui.container(...children)`

Responsive page content, capped at 960 points with 20 point section gaps. Override with maxWidth and gap.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function ContainerExample({ui, state, literal}) {
  return ui.container(ui.text("Summary"), ui.text("Ready"))
}
```

## pageHeader

`ui.pageHeader(title, options = {})`

Section heading with optional description, breadcrumbs (array) and actions (array of buttons). Avoid repeating the page title.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function PageHeaderExample({ui, state, literal}) {
  return ui.pageHeader("Open orders", {breadcrumbs:["Sales","Orders"], description:"Updated today", actions:[ui.button("Refresh").onClick(()=>state.count++)]})
}

export const defaults = {
  "count": 0
}
```

## statGrid

`ui.statGrid(...metrics)`

Wrap up to four metrics per row, minimum width 136. Pass an array of [label,value] pairs or KPI components. KPI text shrinks to fit the available width.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.columns(countOrSizes)`, `.minWidth(points)`, `.align(position)`.

```js
export default function StatGridExample({ui, state, literal}) {
  return ui.statGrid([["Orders",12],["Customers",8]]).columns({sm:2,md:2})
}
```

## action

`ui.action(label, run, options = {})`

Button callback with optional key, variant, icon, disabled or loading binding, shortcut and confirm message. Chain other button modifiers. External writes require a grant and confirmation. Cancellation skips the callback.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.color(name)`, `.variant(style)`, `.required(fields)`, `.confirm(message)`, `.disabled(field)`, `.loading(field)`, `.onClick(action)`, `.size(size)`, `.icon(name)`, `.trailingIcon(name)`, `.submit()`, `.shortcut(letter)`.

```js
export default function ActionExample({ui, state, literal}) {
  return ui.action("Archive",()=>state.archived=1,{confirm:"Archive?",key:"archive"})
}

export const defaults = {
  "archived": 0
}
```

## filters

`ui.filters(search, choices = [], page)`

Search field and removable chips. Choices are [binding,label,options] with zero meaning all. Resets the optional page index to zero on changes. Filter your data using the bound indices.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function FiltersExample({ui, state, literal}) {
  return ui.filters("term", [["status","Status",["All","Open"]]], "page")
}

export const defaults = {
  "term": "",
  "status": 0,
  "page": 0
}
```

## dataGrid

`ui.dataGrid(rows, columns, options = {})`

Searchable resourceTable with string keys or tableColumn definitions. Use search, sort, page, selection and rowActions options. Four or more columns switch to labeled records below 112 points per column. Set breakpoint to choose the width. Apply optional filters choices in your own query. SQLite paging requires page. Use an array for bulk actions.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function DataGridExample({ui, state, literal}) {
  return ui.dataGrid(state.rows, ["name","status"], {search:"term", sort:"sort", page:"page", breakpoint:480})
}

export const defaults = {
  "rows": [
    {
      "id": 1,
      "name": "Lee",
      "status": "Active"
    }
  ],
  "term": "",
  "sort": 0,
  "page": 0
}
```

## bulkActions

`ui.bulkActions(rows, selection, actions)`

Resolve a table's comma-separated one-based original positions to records. Pass the same array and selection binding to the grid, refresh on selection change and clear selection after mutation. Actions receive selected records; use confirm for destructive operations.

```js
export default function BulkActionsExample({ui, state, literal}) {
  return ui.column(ui.resourceTable(state.rows,[ui.tableColumn("name")],{selection:"picked",bulkActions:[]}),ui.bulkActions(state.rows,"picked",[{label:"Count",run:items=>state.count=items.length}]))
}

export const defaults = {
  "rows": [
    {
      "id": 1,
      "name": "Lee",
      "status": "Active"
    }
  ],
  "picked": "1",
  "count": 0
}
```

## recordDetail

`ui.recordDetail(title, groups, ...actions)`

Render a record with named property groups and optional header buttons.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function RecordDetailExample({ui, state, literal}) {
  return ui.recordDetail("Sam", {Contact:{Email:"sam@example.org"},Team:{Role:"Lead"}})
}
```

## recordForm

`ui.recordForm(fields, save, cancel)`

Responsive validated form capped at 760 points. Save runs on valid submission; optional cancel must reset your draft.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function RecordFormExample({ui, state, literal}) {
  return ui.recordForm([ui.input("name").label("Name").required()],()=>state.saved=state.name,()=>state.name="")
}

export const defaults = {
  "name": "",
  "saved": ""
}
```

## resource

`ui.resource(source, fields, options = {})`

CRUD with a table, required text inputs, Add, Edit, Cancel, Save and confirmed Delete. Pass db.table(name) with auto integer id and a page binding, or a state array field plus newId(rows). Map each record key to a separate string draft binding. Initialize mode (empty string) and selected (same type as id); options can rename those bindings and supply search, sort, page. Use a dedicated form for other types.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function ResourceExample({ui, state, literal}) {
  return ui.resource("rows", {name:"draftName",status:"draftStatus"}, {search:"term",newId:rows=>Math.max(0,...rows.map(r=>r.id))+1})
}

export const defaults = {
  "rows": [
    {
      "id": 1,
      "name": "Lee",
      "status": "Active"
    }
  ],
  "draftName": "",
  "draftStatus": "",
  "term": "",
  "mode": "",
  "selected": 0
}
```

## formGrid

`ui.formGrid(...fields)`

Responsive grid of two fields per row when each fits 200 points. Override with .columns(1–6) and .minWidth(points). Put actions in a separate buttonGroup below the grid.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.columns(countOrSizes)`, `.minWidth(points)`, `.align(position)`.

```js
export default function FormGridExample({ui, state, literal}) {
  return ui.form(ui.formGrid(ui.input("name").label("Name").required(), ui.input("email").label("Email").email()), ui.buttonGroup(ui.button("Save").submit())).onSubmit(()=>state.saved=state.name)
}

export const defaults = {
  "name": "",
  "email": "",
  "saved": ""
}
```

## toolbar

`ui.toolbar(title, ...actions)`

Place a string, text, input or badge on the left and compact buttons on the right. With .overflow('menu'), the last labeled buttons move into More as space runs out. Put the primary action first. Use literal for external titles.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.minWidth(points)`, `.tracks(sizes)`, `.wrap(boolean = true)`, `.overflow(mode)`, `.align(position)`, `.onClick(action)`.

```js
export default function ToolbarExample({ui, state, literal}) {
  return ui.toolbar("Tickets",ui.button("New").variant("primary").onClick(()=>state.count++),ui.button("Refresh").onClick(()=>state.count++),ui.button("Reset count").onClick(()=>state.count=0)).overflow("menu")
}

export const defaults = {
  "count": 0
}
```

## queryView

`ui.queryView(result, render, empty = "No records")`

Pass a query result or null for a missing connection. Shows loading, an error with Retry (result.refresh), or empty text/component for null data and empty arrays. Calls render(data) for populated results, including cached data during refresh. With cacheFor in seconds, a temporary failure can return stale data with a warning and Retry. Extract arrays in the loader. Use granted reads only.

```js
export default function QueryViewExample({ui, state, literal}) {
  return ui.queryView({data:state.rows}, rows=>ui.column(rows.map(row=>ui.text(literal(row.name)))), "No customers")
}

export const defaults = {
  "rows": [
    {
      "id": 1,
      "name": "Lee",
      "status": "Active"
    }
  ]
}
```

## toCents

`ui.toCents(price, quantity = "1")`

Money calculation: parse a nonnegative decimal price (up to two places) and multiply by optional fractional quantity (up to six places). Returns integer cents rounded half up, or null for invalid input or unsafe totals. Prefer decimal strings, at most 24 characters each. Zero is valid.

```js
export default function ToCentsExample({ui, state, literal}) {
  return ui.text(ui.formatCents(ui.toCents("19.98", "1.5")))
}
```

## percentCents

`ui.percentCents(cents, percent)`

Compute tax or discount on nonnegative safe integer cents. Percent is a nonnegative decimal with up to six places and 24 characters, e.g. "8.25". Round half up to integer cents; invalid or unsafe results return null.

```js
export default function PercentCentsExample({ui, state, literal}) {
  return ui.text(ui.formatCents(ui.percentCents(200, "8.25")))
}
```

## formatCents

`ui.formatCents(cents, symbol = "$")`

Format signed safe integer cents as a string with two decimal places. Invalid input throws; check toCents and percentCents for null first.

```js
export default function FormatCentsExample({ui, state, literal}) {
  return ui.text(ui.formatCents(2997))
}
```

## moveItem

`ui.moveItem(source, from, target, to)`

Move one item between arrays in an action and return it. For reordering pass the same array twice. Indices are zero-based after removal.

```js
export default function MoveItemExample({ui, state, literal}) {
  return ui.button("Move first to end").onClick(() => ui.moveItem(state.jobs, 0, state.jobs, state.jobs.length - 1))
}

export const defaults = {
  "jobs": [
    "Plan",
    "Build"
  ]
}
```

## sortable

`ui.sortable(items, render)`

Render fixed-height rows with render(item, index). For large lists use .virtual(["title"]) with a single template per column. Pass fields directly to ui.text, ui.badge or ui.avatar; compute derived strings before building the list. Use .onItemClick((item,index)=>...) for actual records. Drag headers with .onColumnMove on the horizontal scroll. Within one horizontal scroll, lists with the same nonempty group accept cross-column drops. The destination onDrop takes precedence over the source onMove. Update your data in the callback: source and target are list IDs, from and to are zero-based positions, with to measured after removal. For external writes require a granted tool and confirmMove on the board. For the compact bound form ui.sortable("tasks").bind("columns"), see ui.kanban.

Methods: `.key(id)`, `.id(string)`, `.group(string)`, `.header(component)`, `.width(points)`, `.height(points)`, `.itemHeight(points)`, `.onMove(callback)`, `.onDrop(callback)`, `.confirmMove(message)`, `.dragHandle()`, `.fillHeight(reserved = 180)`, `.virtual(fields)`, `.onItemClick(callback)`, `.horizontal()`.

```js
export default function SortableExample({ui, state, literal}) {
  return ui.scroll(state.lists.map(list =>
    ui.sortable(list.items.map(title => ({title})), row => ui.card(ui.text(row.title)).pad(10))
      .virtual(["title"]).onItemClick(item => ui.drawer(ui.text(literal(item.title))).title("Details").secondary("Close"))
      .id(list.id).group("jobs").header(ui.text(literal(list.id)))
      .itemHeight(64).onMove(({source, from, target, to}) => {
        const items = id => state.lists.find(l => l.id === id).items
        ui.moveItem(items(source), from, items(target), to)
      })
  )).horizontal().width(260).fillHeight().key("jobs")
    .onColumnMove(({from, to}) => ui.moveItem(state.lists, from, state.lists, to))
}

export const defaults = {
  "lists": [
    {
      "id": "Inbox",
      "items": [
        "Read brief",
        "Plan launch"
      ]
    },
    {
      "id": "Done",
      "items": []
    }
  ]
}
```

## draggable

`ui.draggable(item, component)`

Wrap a record and its view for use inside ui.dropZone. Within one horizontal scroll, lists with the same nonempty group accept cross-column drops. The destination onDrop takes precedence over the source onMove. Update your data in the callback: source and target are list IDs, from and to are zero-based positions, with to measured after removal. For external writes require a granted tool and confirmMove on the board.

```js
export default function DraggableExample({ui, state, literal}) {
  return ui.scroll(["inbox", "done"].map(id =>
    ui.dropZone(id, state[id].map(job =>
      ui.draggable(job, ui.card(ui.text(literal(job))).pad(10))
    )).group("work").header(ui.text(id))
      .onDrop(({item, source, from, target, to}) => {
        state[source].splice(from, 1)
        state[target].splice(to, 0, item)
      })
  )).horizontal().width(220).height(240).key("work")
}

export const defaults = {
  "inbox": [
    "Review"
  ],
  "done": []
}
```

## dropZone

`ui.dropZone(id, ...children)`

Accept ui.draggable children or an array. An empty zone can receive drops. Within one horizontal scroll, lists with the same nonempty group accept cross-column drops. The destination onDrop takes precedence over the source onMove. Update your data in the callback: source and target are list IDs, from and to are zero-based positions, with to measured after removal. For external writes require a granted tool and confirmMove on the board.

Methods: `.key(id)`, `.id(string)`, `.group(string)`, `.header(component)`, `.width(points)`, `.height(points)`, `.itemHeight(points)`, `.onMove(callback)`, `.onDrop(callback)`, `.confirmMove(message)`, `.dragHandle()`, `.fillHeight(reserved = 180)`.

```js
export default function DropZoneExample({ui, state, literal}) {
  return ui.scroll(["inbox", "done"].map(id =>
    ui.dropZone(id, state[id].map(job =>
      ui.draggable(job, ui.card(ui.text(literal(job))).pad(10))
    )).group("work").header(ui.text(id))
      .onDrop(({item, source, from, target, to}) => {
        state[source].splice(from, 1)
        state[target].splice(to, 0, item)
      })
  )).horizontal().width(220).height(240).key("work")
}

export const defaults = {
  "inbox": [
    "Review"
  ],
  "done": []
}
```

## component

`ui.component(render)`

Create a reusable function. The renderer receives props and the page context.

```js
export default function ComponentExample({ui, state, literal}) {
  return ui.component(({name}, {ui}) => ui.text(name))({name:"Sam"})
}
```

## records

`ui.records(field)`

Access a state array through .rows and record methods. IDs must be unique strings or integers. Mutate in callbacks.

Methods: `.get(id)`, `.where(field, value)`, `.add(row)`, `.edit(id, values)`, `.remove(id)`.

```js
export default function RecordsExample({ui, state, literal}) {
  return ui.text(ui.records("rows").get(1).name)
}

export const defaults = {
  "rows": [
    {
      "id": 1,
      "name": "Lee",
      "status": "Active"
    }
  ]
}
```

## accordionGroup

`ui.accordionGroup(...accordions)`

Stack accordion components separated by dividers.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function AccordionGroupExample({ui, state, literal}) {
  return ui.accordionGroup(ui.accordion(ui.text("Details")).label("Order").bind("open"))
}

export const defaults = {
  "open": 1
}
```

## emptyState

`ui.emptyState(title, description, ...actions)`

Center a title, optional description and actions inside a card.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.color(name)`, `.label(text)`, `.gap(points)`, `.pad(points)`, `.radius(points)`, `.variant(style)`, `.selected(boolean = true)`, `.onClick(action)`.

```js
export default function EmptyStateExample({ui, state, literal}) {
  return ui.emptyState("No orders", "Orders will appear here.")
}
```

## form

`ui.form(...children)`

Connect validated fields to Return and buttons marked submit.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`, `.onSubmit(callback)`.

```js
export default function FormExample({ui, state, literal}) {
  return ui.form(ui.input("name").required(), ui.button("Save").submit())
    .onSubmit(() => state.saved = state.name)
}

export const defaults = {
  "name": "",
  "saved": ""
}
```

## decimal

`ui.decimal(field, digits = 2)`

Use a string binding for a fixed-precision number input.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.color(name)`, `.label(text)`, `.description(text)`, `.error(message)`, `.hint(text)`, `.prefix(text)`, `.suffix(text)`, `.size(size)`, `.icon(name)`, `.readOnly(boolean)`, `.copyable(boolean)`, `.required(fields)`, `.validate(check)`, `.onChange(action)`, `.onSubmit(action)`, `.min(value)`, `.max(value)`, `.reactive(boolean)`, `.precision(digits)`.

```js
export default function DecimalExample({ui, state, literal}) {
  return ui.decimal("price", 2).label("Price")
}

export const defaults = {
  "price": "19.90"
}
```

## breadcrumbs

`ui.breadcrumbs(...items)`

Separate strings or components with chevrons.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.minWidth(points)`, `.tracks(sizes)`, `.wrap(boolean = true)`, `.overflow(mode)`, `.align(position)`, `.onClick(action)`.

```js
export default function BreadcrumbsExample({ui, state, literal}) {
  return ui.breadcrumbs("Team", "Projects")
}
```

## kbd

`ui.kbd(keys)`

Display a shortcut as a small badge.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.color(name)`, `.size(size)`, `.icon(name)`, `.trailingIcon(name)`, `.onRemove(callback)`.

```js
export default function KbdExample({ui, state, literal}) {
  return ui.kbd("Ctrl+K")
}
```

## descriptionList

`ui.descriptionList(rows)`

Display an object or an array of string pairs as key-value rows.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.color(name)`.

```js
export default function DescriptionListExample({ui, state, literal}) {
  return ui.descriptionList({Owner:"Anita", Status:"Active"})
}
```

## avatarGroup

`ui.avatarGroup(names)`

Display initials for a list of names.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.minWidth(points)`, `.tracks(sizes)`, `.wrap(boolean = true)`, `.overflow(mode)`, `.align(position)`, `.onClick(action)`.

```js
export default function AvatarGroupExample({ui, state, literal}) {
  return ui.avatarGroup(["Lee Wu", "Ana Silva"])
}
```

## tree

`ui.tree(items)`

Use label, bind and children for branches. Leaves take label or content.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function TreeExample({ui, state, literal}) {
  return ui.tree([{label:"Projects", bind:"open", children:[{label:"Launch"}]}])
}

export const defaults = {
  "open": 1
}
```

## panels

`ui.panels(binding, left, right)`

Split two panels using a numeric percentage binding.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.bind(field)`, `.breakpoint(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.sidebarWidth(points)`, `.mobile(pane)`, `.color(name)`.

```js
export default function PanelsExample({ui, state, literal}) {
  return ui.panels("split", ui.text("List"), ui.text("Detail"))
}

export const defaults = {
  "split": 40
}
```

## verticalTabs

`ui.verticalTabs(binding, pages)`

Switch between named views using a zero-based numeric binding.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.color(name)`, `.bind(field)`, `.options(items)`, `.icons(names)`, `.badges(labels)`, `.breakpoint(points)`.

```js
export default function VerticalTabsExample({ui, state, literal}) {
  return ui.verticalTabs("tab", {Home:ui.text("Home"), Team:ui.text("Team")})
}

export const defaults = {
  "tab": 0
}
```

## notifications

`ui.notifications(rows, ...actions)`

Show a feed of string pairs or an empty state. This does not send notifications.

```js
export default function NotificationsExample({ui, state, literal}) {
  return ui.notifications([["Ana", "Reviewed the draft"]])
}
```

## wizard

`ui.wizard(binding, steps, finish)`

Use a zero-based step index and pairs of titles and components. Finish runs after validation.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function WizardExample({ui, state, literal}) {
  return ui.wizard("step", [["Name",ui.input("name").required()],["Review",ui.text("{name}")]], () => state.saved = 1)
}

export const defaults = {
  "step": 0,
  "name": "",
  "saved": 0
}
```

## repeater

`ui.repeater(rows, render, add)`

Render editable rows with move-up and remove controls. The add callback appends a row.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function RepeaterExample({ui, state, literal}) {
  return ui.repeater(state.items, item => ui.text(literal(item)), () => state.items.push("New"))
}

export const defaults = {
  "items": [
    "First"
  ]
}
```

## tagsInput

`ui.tagsInput(field, draft)`

Add or remove strings using an array binding and a string draft.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function TagsInputExample({ui, state, literal}) {
  return ui.tagsInput("tags", "draft")
}

export const defaults = {
  "tags": [
    "Design"
  ],
  "draft": ""
}
```

## commandPalette

`ui.commandPalette(query, commands)`

Filter pairs of command names and callbacks. Return runs the first match.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function CommandPaletteExample({ui, state, literal}) {
  return ui.commandPalette("query", [["Clear", () => state.query = ""]])
}

export const defaults = {
  "query": ""
}
```

## resourceTable

`ui.resourceTable(rows, columns, options = {})`

Accept an array, query result or database builder and up to eight column definitions. Pass bindings and rowActions or bulkActions in options. Set breakpoint (200–1800) to switch to labeled records on narrow screens.

```js
export default function ResourceTableExample({ui, state, literal}) {
  return ui.resourceTable(state.rows, [
    ui.tableColumn("name").label("Name").width(180),
    ui.tableColumn("status").label("State").badge("mint")
  ])
}

export const defaults = {
  "rows": [
    {
      "id": 1,
      "name": "Lee",
      "status": "Active"
    }
  ]
}
```

## tableColumn

`ui.tableColumn(field)`

Define a resourceTable column. The value callback receives the source record.

Methods: `.label(text)`, `.format(format)`, `.value(callback)`, `.width(points)`, `.align(position)`, `.sortable(boolean)`, `.searchable(boolean)`, `.render(callback)`, `.badge(color)`.

```js
export default function TableColumnExample({ui, state, literal}) {
  return ui.resourceTable(state.rows, [
    ui.tableColumn("name").label("Name").width(180),
    ui.tableColumn("status").label("State").badge("mint")
  ])
}

export const defaults = {
  "rows": [
    {
      "id": 1,
      "name": "Lee",
      "status": "Active"
    }
  ]
}
```

## pages

`ui.pages(root)`

Render the active branch of a page tree. Each active child needs when, title, back and render.

```js
export default function PagesExample({ui, state, literal}) {
  return ui.pages({render:() => ui.text("Home")})
}
```

## routes

`ui.routes(field, ...roots)`

Bind a string route to named pages. Navigate inside callbacks using go and back.

```js
export default function RoutesExample({ui, state, literal}) {
  return ui.routes("screen",
    ui.route("home", ({go}) => ui.button("Open").onClick(() => go("home.details")))
      .child(ui.route("details", ({back}) => ui.button("Back").onClick(back)))
  )
}

export const defaults = {
  "screen": "home"
}
```

## route

`ui.route(name, render)`

Define a page for ui.routes. Use child to nest more route definitions.

Methods: `.title(text)`, `.onLeave(callback)`, `.child(routes)`.

```js
export default function RouteExample({ui, state, literal}) {
  return ui.routes("screen",
    ui.route("home", ({go}) => ui.button("Open").onClick(() => go("home.details")))
      .child(ui.route("details", ({back}) => ui.button("Back").onClick(back)))
  )
}

export const defaults = {
  "screen": "home"
}
```

## searchSelect

`ui.searchSelect(query, selection, search)`

Return up to 20 visible [id, label] pairs from the search function.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function SearchSelectExample({ui, state, literal}) {
  return ui.searchSelect("query", "picked", q => [["a","Ana"],["b","Ben"]].filter(pair => pair[1].includes(q)))
}

export const defaults = {
  "query": "",
  "picked": ""
}
```

## notice

`ui.notice(message, undo, progress)`

Display an inline message with optional undo callback and percentage.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.color(name)`, `.label(text)`, `.gap(points)`, `.pad(points)`, `.radius(points)`, `.variant(style)`, `.selected(boolean = true)`, `.onClick(action)`.

```js
export default function NoticeExample({ui, state, literal}) {
  return ui.notice("Saved", () => state.saved = 0, 100)
}

export const defaults = {
  "saved": 1
}
```

## datePresets

`ui.datePresets(binding, items)`

Assign a preset value using [title, value] pairs.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.align(position)`.

```js
export default function DatePresetsExample({ui, state, literal}) {
  return ui.datePresets("day", [["Launch","2026-12-01"]])
}

export const defaults = {
  "day": ""
}
```

## dashboard

`ui.dashboard(metrics, ...sections)`

Place a row of metrics above the remaining sections.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function DashboardExample({ui, state, literal}) {
  return ui.dashboard([ui.kpi("42").label("Orders")], ui.text("This week"))
}
```

## responsive

`ui.responsive(minimum, ...children)`

Wrap a row when each child would get less than the minimum width.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.minWidth(points)`, `.tracks(sizes)`, `.wrap(boolean = true)`, `.overflow(mode)`, `.align(position)`, `.onClick(action)`.

```js
export default function ResponsiveExample({ui, state, literal}) {
  return ui.responsive(180, ui.text("Left"), ui.text("Right"))
}
```

## resourceList

`ui.resourceList(filters, grid, ...footer)`

Place a filter toolbar above a grid with optional footer nodes.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function ResourceListExample({ui, state, literal}) {
  return ui.resourceList([ui.input("query")], ui.table([["Name"],["Lee"]]).filter("query"))
}

export const defaults = {
  "query": ""
}
```

## resourceDetail

`ui.resourceDetail(title, properties, related)`

Combine a heading, key-value pairs and a related component.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function ResourceDetailExample({ui, state, literal}) {
  return ui.resourceDetail("Team", [["Lead","Ana"]], ui.text("Projects"))
}
```

## settings

`ui.settings(groups)`

Each group is an array containing a label followed by components.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function SettingsExample({ui, state, literal}) {
  return ui.settings([["Account",ui.input("name").label("Name")]])
}

export const defaults = {
  "name": ""
}
```

## masterDetail

`ui.masterDetail(list, body, bind)`

Resizable split. Set the percentage binding to zero to start at sidebarWidth. Below breakpoint, .mobile('pane') shows only the list until its selection sets pane to 1. Back resets pane to 0. Without mobile both panes stack.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.bind(field)`, `.breakpoint(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.sidebarWidth(points)`, `.mobile(pane)`, `.color(name)`.

```js
export default function MasterDetailExample({ui, state, literal}) {
  return ui.masterDetail(ui.button("Open Launch").onClick(()=>state.pane=1),ui.text("Launch details"),"split").sidebarWidth(280).mobile("pane")
}

export const defaults = {
  "split": 0,
  "pane": 0
}
```

## editor

`ui.editor(actions, document, inspector, bind)`

Place a toolbar above a resizable document and inspector.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.width(points)`, `.minWidth(points)`, `.maxWidth(points)`, `.height(points)`, `.fillHeight(reserved = 180)`, `.onClick(action)`.

```js
export default function EditorExample({ui, state, literal}) {
  return ui.editor([ui.text("Edit")], ui.textarea("draft"), ui.text("Inspector"), "split")
}

export const defaults = {
  "draft": "",
  "split": 60
}
```

## workspace

`ui.workspace(bind, pages)`

Build a sidebar from a named object of views with a numeric selection binding.

Methods: `.key(id)`, `.show(field)`, `.equals(value)`, `.onHover(contentOrAction)`, `.gap(points)`, `.color(name)`, `.bind(field)`, `.options(items)`, `.icons(names)`, `.badges(labels)`, `.breakpoint(points)`.

```js
export default function WorkspaceExample({ui, state, literal}) {
  return ui.workspace("tab", {Inbox:ui.text("Inbox"), Sent:ui.text("Sent")})
}

export const defaults = {
  "tab": 0
}
```
