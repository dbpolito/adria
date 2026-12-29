# Recipes and templates

Each example is a complete page. Save the script and run
`./adria --page path/to/billing.js`, substituting the
script you chose. Edits in the playground stay local.

On desktop, [create a workspace](development.md#development-live-development) to keep
changes between launches. In the browser, open **State → Backup** on a secure
origin to download an encrypted copy of the live values and database change
history, which can include earlier or deleted values. Restore it in the
same template using the password you chose. Restoring replaces the current
script with the original example. The password stays in the browser dialog,
outside PsychoScript. Browser backups use Web Crypto with AES-GCM and a key
derived from the password using PBKDF2-SHA-256. Keep your password safe.

## Customer accounts

Click **Open** beside a company. Add a contact, edit its annual value
and save. Contacts use the company ID, so sorting or renaming a company
keeps the relationship intact. Remove all contacts before deleting an account.

<iframe title="Interactive crm playground" src="../assets/live/preview.html?recipe=crm" loading="lazy" style="display:block;width:100%;height:1150px;border:0;border-radius:12px"></iframe>

[crm.js](/assets/pages/crm.js)

### Application tables

In a workspace the CRM uses `app_crm__companies` and `app_crm__contacts`
in `state.sqlite`. The host supplies the prefix. For example, these reads
use the current app's tables:

```js
const companies = db.table("companies")
const active = companies.where("stage", "Active").orderBy("name")
const rows = active.limit(10).offset(0).get()
const total = active.sum("amount")
const account = companies.find(state.account)
```

Adria runs `migrations/*.js` in filename order on workspace creation or
reopen. Use names like `2026_12_27_000001_create_crm.js`. Insert starter
records in the migration with `db.table("companies").insert(rows)`. SQLite tracks each
completed filename per app. Add a new file to create another table.
In a callback, call `companies.insert(record)`,
`companies.where("id", id).update(fields)` or
`companies.where("id", id).delete()`. Capture the ID when opening an editor.
Routes, filters and draft values stay in `state`.

Passing a query to `ui.resourceTable` with `page` lets SQLite search, sort
and fetch only the requested page. Use an input change callback to reset
the page when the filter changes. `--page` and standalone browser demos
run SQLite in memory. `--showcase` uses a temporary workspace that resets
on each launch. In the showcase inspector, open **Database** to
browse the current application's tables and records.
`ui.records` remains available for ordinary state arrays.

### Linked page files

The native CRM starts in `examples/crm.js`. Its list, account editor and
contact form live in `examples/pages/Accounts.js`, `Account.js` and
`Contact.js`. Run `./adria --showcase` and press ⌘I (Ctrl+I on Linux and
Windows) inside the CRM to switch files. In a persistent workspace these
files live beside `apps/crm/index.js` in its `pages/` directory.

Define the page hierarchy once. Each `.child()` adds a level to the route
name and the breadcrumb trail.

```js
import Accounts from "./pages/Accounts.js"
import Account from "./pages/Account.js"
import Contact from "./pages/Contact.js"

export default function CRM({ ui, state }) {
  return ui.routes("route",
    ui.route("accounts", Accounts).child(
      ui.route("account", Account)
        .title(state.company || "New account")
        .onLeave(() => state.company = "")
        .child(ui.route("contact", Contact).title("New contact"))
    )
  )
}

export const defaults = {"route":"accounts","company":""}
```

`pages/Accounts.js`:

```js
export default function Accounts({ ui, go, route }) {
  return ui.button("New account").onClick(() => go(route.accounts.account))
}
```

`pages/Account.js`:

```js
export default function Account({ ui, go, route, back }) {
  return ui.column(
    ui.input("company").label("Company"),
    ui.button("Add contact").onClick(() => go(route.accounts.account.contact)),
    ui.button("Cancel").onClick(back)
  )
}
```

`pages/Contact.js`:

```js
export default function Contact({ ui, back }) {
  return ui.button("Return to account").onClick(back)
}
```

`go(route.accounts.account.contact)` and `go("accounts.account.contact")`
open the same page. The first argument to `ui.routes` names the state field
that stores this dotted string. Only the active page renders. Each page
receives `ui`, `db`, `state`, `literal`, `route`, `go` and `back`.

Use `.child(first, second)` for siblings. Names must be unique within a
parent. Up to eight child levels are supported. `back()` goes up one level.
Leaving a branch runs `.onLeave()` callbacks from the deepest page up to
the shared parent, excluding that parent. In this example, returning from
Contact to Account keeps the company draft. Clicking the Accounts breadcrumb
clears it. Existing flat route maps and unambiguous short names still work.

Adria accepts up to 16 local default imports from `pages/` in the exact
form above. Up to 16 migrations are discovered separately.
Keep them at the top, one per line. Each filename must match its exported
function name. The desktop host bundles them before running the sandbox.
Browser previews and downloadable scripts contain the complete bundle.

### Inline child pages

Use `ui.pages` as the page detail. Each level picks one child whose `when`
is true. Only the active page calls `render`, so hidden forms do not run
validation. Children use the same state and canvas widget as their parent.

```js
return ui.page().title("Accounts").detail(ui.pages({
  render: () => ui.button("New account").onClick(() => state.editing = 1),
  children: [{
    when: state.editing, title: "New account",
    render: () => ui.input("company").label("Company"),
    back: () => state.editing = 0
  }]
}))
```

Start with `{"editing":0,"company":""}`. Escape runs the current child's
`back` callback. Clicking an ancestor in the header runs each `back` callback
up to that page, deepest first. Use `children` again to nest up to eight
levels. Narrow headers show a Back button when the parent title won't fit.

## Project planner

Drag headers to reorder columns. Search tasks, filter by assignee or priority,
and drag cards between columns. Click a card to edit it or use **Task list**
to change its status with the keyboard. Both views edit the same records.

<iframe title="Interactive planner playground" src="../assets/live/preview.html?recipe=planner" loading="lazy" style="display:block;width:100%;height:1100px;border:0;border-radius:12px"></iframe>

[planner.js](/assets/pages/planner.js)

## Sales analytics

Compare regional sales with targets. Pick a region to recalculate the
metrics, switch the chart type and sort or page through the source records.

<iframe title="Interactive insights playground" src="../assets/live/preview.html?recipe=insights" loading="lazy" style="display:block;width:100%;height:1230px;border:0;border-radius:12px"></iframe>

[insights.js](/assets/pages/insights.js)

## Controls and design tokens

Switch between light and dark. Try **Edit profile**, change the name, then
open and close the inner dialog. Cancel the outer dialog to test discard confirmation.

<iframe title="Interactive controls playground" src="../assets/live/preview.html?recipe=controls" loading="lazy" style="display:block;width:100%;height:1480px;border:0;border-radius:12px"></iframe>

[controls.js](/assets/pages/controls.js)

| Token | Use |
| --- | --- |
| `sm`, `md`, `lg` | 30, 36 and 42 point standalone controls. `small` retains the content-sized button behavior. Connected buttons share a 32 point row. |
| `ink`, `muted`, `accent` | Main text, supporting text and the current accent. |
| `success`, `info`, `warning`, `danger` | Theme-aware aliases for mint, blue, amber and rose. `green` and `red` also map to mint and rose. Pair color with a label. |
| `kit.CONTROL_RADIUS`, `kit.CONTROL_GAP` | 7 point corners and 6 point spacing. |
| `.icon(name)`, `.trailingIcon(name)` | Text symbols such as `plus`, `checkmark`, `pencil` and `arrow.right`. A literal glyph also works. |

PsychoScript:

```js
ui.button("Save").icon("checkmark").variant("primary").size("md").onClick(save)
```

Native Blood:

```blood
kit.button("Save",kit.set_number("saved",1)).icon("checkmark").primary().size("md")
```

Use `.panelWidth(440)` for the open panel. `.confirmDiscard()` applies to
Cancel, ×, Escape and backdrop dismissal. Confirming restores the entire
widget state captured when the panel opened. Keep unrelated edits out of
the panel. A successful script replaces the view and closes the panels.

## Forms and decimal input

Submit the empty invoice. After entering an email, try `-12.50` and `12.345`.
Press Return or use the submit button. Rules run in the page worker.

<iframe title="Interactive billing playground" src="../assets/live/preview.html?recipe=billing" loading="lazy" style="display:block;width:100%;height:1080px;border:0;border-radius:12px"></iframe>

[billing.js](/assets/pages/billing.js)

`ui.form(...children).onSubmit(save)` connects `.submit()` buttons and
editable fields without an explicit Return handler. Use rows, grids, cards,
sections, stacks, scrolls, columns and button groups inside the form.
Hidden groups are skipped. An explicit field error blocks submission.
Use `.validate(value => value === "admin" ? "Name reserved" : "")` for a
custom rule. Keep checks pure: they can run on each render.

`ui.decimal("amount", 2)` is shorthand for `ui.number("amount").precision(2)`.
Initialize **a string** to preserve intermediate input such as `-` and `1.`.
Use `.min()` and `.max()` to constrain signed values on submit. Precision
checks the number of fractional digits (0–6). It does not round the value.
Plain `number` keeps its existing integer binding and 0–100 limits.

For dependent fields, put `.show("enabled").equals(1)` on a field or group.
Use `.readOnly(true)` to display an immutable value. A native equivalent is
`kit.input("email").read_only().description("Managed by your organization.")`.

## Resource table

Add a member, then use **Edit** or **More** in that row to edit, activate or remove that person. Check two
boxes to activate both. The callbacks receive original records, even when
the table order changes.

<iframe title="Interactive directory playground" src="../assets/live/preview.html?recipe=directory" loading="lazy" style="display:block;width:100%;height:890px;border:0;border-radius:12px"></iframe>

[directory.js](/assets/pages/directory.js)

Use `breakpoint:480` in the options for labeled records below 480 points.
The mobile layout keeps sorting, custom cells, selection and actions.

`ui.resourceTable(rows, columns, options)` accepts up to 100 records and
eight columns. A column has `field`, optional `label`, `format` (`text`,
`number`, `usd`, `status`) and optional `value(row)`. Set `bind` for
selected-row actions and `selection` for bulk actions. Clicking the active row
again resets `bind` to `0` and leaves checked rows alone. Clear both after deleting records:
the native table identifies rows by one-based source position. `empty`
accepts a replacement view when there are no records.
Pass `loading: true` for a skeleton, or `error: message` for a callout.
See [data sources](data.md) for the asynchronous host viewer.

### Column definitions

Use `ui.tableColumn(field)` to configure each column independently. You can
mix fluent columns with plain objects in the same table.

```js
ui.resourceTable(state.people, [
  ui.tableColumn("name").label("Member").width(150)
    .render((name, person) => ui.column(
      ui.text(literal(name)).weight("medium"),
      ui.text(literal(person.email)).size("small").color("muted")
    ).gap(2)),
  ui.tableColumn("status").label("Status").align("center")
    .badge(value => value === "Active" ? "success" : "amber"),
  { field: "total", label: "Paid", format: "usd", searchable: false }
], { sort: "sort", filter: "query" })
```

- `value(record, index)` computes the value used for sorting and search.
  `render(value, record, index)` returns a UI component for display. The
  index is zero-based in the original array. Use `literal` from the page
  context for user text in custom components. Rendered labels and secondary
  lines don't affect search.
- `badge(color)` is shorthand for a badge renderer. Pass a color name or a
  function of `(value, record, index)`. A custom renderer replaces the
  built-in format and inline editor for that column.
- `width(150)` sets a relative weight (40–300, default 100). User-resized
  widths take precedence. `align("start" | "center" | "end")` positions
  the heading and cell content. Full-width components such as `ui.text`
  can set their own text alignment.
- `sortable(false)` and `searchable(false)` exclude a column from the
  table's `sort` and `filter` bindings. Both default to true.

For `ui.table(rows)`, pass `.columnDefs([{}, { cells: [...] }])` with one
object per column. Each accepts `width`, `align`, `sortable`, `searchable`
and optional `cells` containing one component per source record. Native
Kit uses `.table_columns([kit.TableColumn {}, ...])`. Custom cells and
their children count toward the 512-node limit across all pages.

### Actions column

Pass `rowActions` to render a button, icon button, dropdown or button
group beside each record. No selection or `bind` is required. The callback
receives the original record and its zero-based source index.

```js
ui.resourceTable(state.people, [{ field: "name", label: "Name" }], {
  rowActions: person => ui.buttonGroup(
    ui.button("Edit").onClick(() => edit(person)),
    ui.dropdown(
      ui.button("Activate").onClick(() => activate(person))
    ).label("More")
  ).align("end")
})
```

On a plain table use `.rowActions(controls)` with one control per data row
in source order, excluding the header. The native equivalent is
`kit.table(rows).row_actions(controls)`. Actions follow their row when
sorted, filtered or paginated. On narrow screens they move below the row.
Every control counts toward the page's 512-node limit, including controls
on other pages of the table.

## Guided setup

Try going forward without a name. Add teams with Return, remove one by
clicking its tag, then review your choices.

<iframe title="Interactive onboarding playground" src="../assets/live/preview.html?recipe=onboarding" loading="lazy" style="display:block;width:100%;height:880px;border:0;border-radius:12px"></iframe>

[onboarding.js](/assets/pages/onboarding.js)

## Compositions

These helpers compose existing Kit nodes. They share the renderer, limits
and state model of the underlying components.

| Helper | Arguments |
| --- | --- |
| `ui.wizard("step", steps, finish)` | Zero-based state index, pairs of title and content, and final callback. |
| `ui.tagsInput("tags", "draft")` | Array of strings and a separate text field. |
| `ui.repeater(rows, render, add)` | Mutable array, `(row, index) => node` and an add callback. Use stable keys and separate named bindings for editors. |
| `ui.commandPalette("query", commands)` | Text binding and `[label, callback]` pairs. Ctrl/Command + Shift + K focuses search. Return runs the first match. |
| `ui.searchSelect("query", "selection", search)` | The worker calls `search(query)` on page refresh. Return `[id, label]` pairs from local data. At most 20 matches are shown. |
| `ui.datePresets("date", items)` | `[label, value]` pairs for quick dates or ranges. Supply valid ISO strings and exclude unavailable dates. |
| `ui.notice(message, undo, progress)` | Inline message with optional undo callback and 0–100 progress. Use `.show()` to control visibility. |
| `ui.breadcrumbs(...items)` | Labels or links. |
| `ui.tree(items)` | Branches have `bind`, `label` and `children`. Leaves have `label` or `content`. |
| `ui.panels("split", left, right)` | Draggable percentage binding. |
| `ui.verticalTabs("tab", pages)` | Object mapping titles to page content. |
| `ui.notifications(rows, ...actions)` | Feed pairs and optional buttons. |
| `ui.descriptionList(record)` | Object or array of string pairs. |
| `ui.avatarGroup(names)` | Array of display names, rendered as initials. |
| `ui.kbd("Ctrl K")` | Display a shortcut. Register the actual shortcut separately. |

Set `.density("sm")` on `ui.page()` for compact controls. An explicit size
takes priority. `ui.tabs` and `ui.sidebar` accept `.icons(["star","plus"])`
and `.badges(["{count}",""])` in option order. Use
`ui.avatar("AL").presence("online")` to include a text status.

For file selection use `ui.attachment("filename")`. The browser picker accepts
drag and drop. Approval stores just the name. Page state can be saved and
sent to your agent, so never put credentials or sensitive file contents there.
