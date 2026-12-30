import {integerControls} from './field-catalog.js'

// Each example is a complete, independently testable detail view.
export const entries = []
// Public argument names are stable even when a description is reworded.
const argumentsByKind=Object.fromEntries(Object.entries({
  true:['space','divider','skeleton'],
  label:['button'],rows:['table'],fieldOrTasks:['kanban'],'"state"':['jsonViewer'],
  items:['list','keyValue','timeline','diff','feed'],
  field:['input','number','select','radio','segmented','combo','command','multiSelect','transfer','reorder',
    'datePicker','dateTimePicker','dateRange','monthPicker','timePicker','colorPicker','textarea','codeEditor',
    'richText','map','attachment','image','gallery','compare','pdf','audio','video','sheet','console','drawing','workflow'],
  samples:['chart','sparkline','area','bars','histogram','heatmap','pie','donut'],
  matrix:['multiLine','stackedBars','radar','scatter','bubble','gantt','candlestick','waterfall','funnel','treemap','network']
}).flatMap(([argument,keys])=>keys.map(key=>[key,argument])))

export function constructorArgument(key){
  return integerControls[key]?.argument ?? argumentsByKind[key] ?? 'value'
}
let section
const add = (key, value, schema, behavior, props = {}, state = {}, detail) =>
  entries.push({section,key,schema,behavior,state,detail:detail ?? {[key]:value,...props}})
const items = ['Design','Engineering','Research']
const kids = [{text:'Product',size:'title'}, {text:'Release notes',color:'muted'}]
const choices = {options:items}
const action = {button:'Save',variant:'primary',onClick:{toast:'Saved'}}
const pair = [action,{button:'Cancel',variant:'subtle',onClick:{toast:'Cancelled'}}]
const children = 'Nonempty array of nodes'
const text = 'String with optional state templates'
const num = 'Name of an integer state field'
const str = 'Name of a string state field'
const indexed = 'Array of 1–50 strings. Optional numeric `bind` stores a zero-based index.'
const options = 'Required `options`: 1–20 strings.'

section = 'Layout'
for (const [key,description] of Object.entries({
  column:'Lay out children vertically in source order. Pass children directly or as one array: `ui.column(first, second).gap(8)` or `ui.column(children).gap(8)`. Use `.fillHeight(220)` for an independent scrolling pane. Width is capped by the parent outside a horizontal scroll. Containers skip null and false children.',
  row:'Arrange controls in equal cells or set `.tracks([240,"1fr"])` for a fixed rail and flexible content. `.minWidth(120)` sets when equal cells wrap or explicit tracks stack (40–1,800, default 88). Use `.align("center")` to center them vertically. In a toolbar without explicit tracks, insert `ui.space(true)` to separate two compact groups. The second group moves below the first on narrow pages.',
  grid:'Request 1–6 equal columns with `.columns(3)` (default 2) or `.columns({sm:1,md:2,lg:4})` for available widths below 560, from 560 and from 900 points. Include sm. Missing larger counts inherit the previous count. `.minWidth(120)` (40–1,800, default 88) can reduce the count.',
  section:'Group related content under a heading with `.label("Workspace")`.',
  card:'Group related content. Choose `.variant("surface")`, `"outline"`, `"plain"` or `"tinted"`. Highlight the current record with `.selected(record.id === state.current)` and update the selection in `.onClick`. Adjust spacing with `.pad(12).radius(8)`. For an empty collection use `ui.emptyState(title, description, ...actions)`. Try creating a project, then removing it.',
  scroll:'Constrain children with `.height(130)` or `.fillHeight(180)`. Use `.horizontal().width(260)` for side-by-side panels. Group `ui.sortable(items, render).id(id).group("jobs").onMove(move)` children to drag between independently scrolling lists. For large boards use `.virtual(fields)` on each list and `.onColumnMove(({from,to})=>ui.moveItem(columns,from,columns,to))` on the scroll. See the layouts guide and Planner.'
})) {
  if(key==='card'){
    entries.push({section,key,schema:children,behavior:description,state:{created:0},
      view:`state.created ? ui.card(
        ui.row(ui.text("Meridian").size("title"),ui.badge("Active").color("mint")).wrap().gap(8),
        ui.button("Remove project").variant("danger").confirm("Remove Meridian?").key("remove-project").onClick(()=>state.created=0)
      ).label("Projects").variant("tinted").selected(true) : ui.emptyState("No projects yet","Create a project to organize your tasks.",
        ui.button("Create project").variant("primary").key("create-project").onClick(()=>state.created=1)
      )`})
    continue
  }
  const props = {section:{label:'Workspace'},scroll:{height:130},row:{minWidth:120,tracks:["1fr",108]},grid:{columns:{sm:1,md:2,lg:4}}}
  const content = {scroll:Array(5).fill(kids).flat(),row:pair,grid:[...kids,...kids]}
  add(key,content[key]??kids,children,description,props[key]??{gap:10})
}
add('stack',[{ring:'72',color:'mint'},{text:'72% complete',size:'small'}],children,'Overlay children in source order. Later children paint above earlier ones.')
add('appShell',[{text:'Account',size:'title'},{text:'Profile and preferences'}],'Exactly two nodes','Place a narrow leading pane beside the main content. Below `breakpoint` they stack.')
add('split',kids,'Two nodes and numeric `bind`','Drag the divider to set the left pane percentage (20–80). With a zero binding, `.sidebarWidth(280)` sets the initial width. Below `breakpoint` panes stack unless `.mobile("pane")` selects a single pane. See `ui.masterDetail` for navigation.',{bind:'ratio',sidebarWidth:280},{ratio:0})
add('sticky',[{text:'Teams',size:'title'},{column:Array(4).fill(kids).flat()}],'Header, body and optional footer','Keep the header and optional footer visible around a scrollable body. Adjust `height` for the scroll area.',{height:140})
for (const key of ['space','divider'])
  add(key,true,'Literal `true`',key==='space'?'Insert flexible space. It can collapse when the parent hugs its content.':'Separate adjacent groups with a one-point rule.',{},{},{column:[kids[0],{[key]:true},kids[1]]})

section = 'Content'
for (const [key,[value,description]] of Object.entries({
  kpi:['$48,300','Pair a large value with an optional `label`.'],
  delta:['-8.2%','A leading minus sign turns the value pink. Other changes use mint.'],
  status:['Operational','Display a status supplied by state. Choose a semantic color.'],
  avatar:['AP','Show supplied initials for a person or team.'],
  swatch:['mint','Preview a semantic color name. Pair with a colorPicker via a template.']
})) add(key,value,text,description,['kpi','delta'].includes(key)?{label:'Revenue'}:['status','avatar'].includes(key)?{color:'mint'}:{})
entries.push({
  section,key:'badge',schema:text,state:{},
  behavior:'Mark a category with a short tag. Hover or tap this badge to open a popover. You can attach `.onHover(ui.popover(content))` to other components too, or pass a callback to run once on pointer entry.',
  view:`ui.badge("Beta").color("mint").onHover(
    ui.popover(ui.text("Early access").weight("medium"),ui.text("Available to invited teams.").color("muted")).height(88)
  )`,
})
add('text',null,text,'Use `.size("title")` for headings. Other sizes are `small`, `body` and `display`. Title and display default to medium weight. Adjust `weight`, `align` and `color` as needed. `ui.text(amount).format("currency")` formats numbers in PsychoScript.',{},{},{
  column:[{text:'Quarterly revenue',size:'title'},{text:'$48,300',size:'display'},{text:'Updated 12 minutes ago',size:'small',color:'muted'},{text:'“Make the next step clear.”',size:'title',weight:'regular'}]
})
add('symbol','lucide:sparkles','Icon name, ≤80 bytes, no slash','Use a [Lucide](https://lucide.dev/icons/) name such as `lucide:sparkles`. The bundled vectors work offline on desktop and web. Existing system symbols are also supported.',{color:'rose'})
add('code','const total = hours * rate','Literal string ≤2,048 bytes, or ≤32,768 with `.copyable()`','Render monospaced source. Braces remain literal. `.copyable()` adds a Copy button. Above 2,048 UTF-8 bytes the preview ends with an ellipsis and Copy all copies the complete value.',{copyable:true})
add('markdown','## Release notes\n- New reports\n> Local preview','Template string ≤2,048 bytes, ≤40 lines','Render lightweight line formatting for headings, lists and quotes.')
add('list',items,indexed,'Use `.bind("current")` for selectable rows. Add `.style("chips")` for compact choices with the same binding. For read-only lists omit `bind` and choose `bullets`, `numbered` or `logs`.',{bind:'current',style:'chips'},{current:1})

section = 'Actions and navigation'
const clickSchema = '. Required `onClick`: action or 1–12 actions.'
const clickBehavior = 'Register a callback with `.onClick(save)`. Use `primary` for the main action, `filled` for a softer background, or `danger` for an irreversible action. Pair `danger` with `.confirm("Delete this draft?")` when you need confirmation. `.required(["name"])` checks state before prompting.'
entries.push({
  section,key:'button',schema:text+clickSchema,behavior:clickBehavior,
  state:{clicks:0},
  view:`ui.button("Clicks: " + state.clicks)
    .key("count")
    .variant("primary")
    .onClick(() => state.clicks = (state.clicks + 1) % 101)`,
})
add('iconButton','lucide:bookmark','Icon name ≤80 bytes without slash'+clickSchema,
  'Use a [Lucide](https://lucide.dev/icons/) name and give the action an accessible `.label("Bookmark")`. '+clickBehavior,
  {label:'Bookmark',variant:'ghost',onClick:action.onClick})
const draftActions = [
  {button:'Duplicate',onClick:{toast:'Draft duplicated'}},
  {button:'Archive',onClick:{toast:'Draft archived'}},
]
add('dropdown',draftActions,'Buttons, nested dropdowns and optional dividers. Give the trigger a `label`. Use `.shortcut("d")` on a button for a menu shortcut, and `ui.divider(true).label("Tools")` to name a section.',
  'Open the menu and choose an action. Escape dismisses the menu. Use [select](select.md) when the choice should remain visible as a selected value.',{label:'Draft actions'})
add('buttonGroup',[action,{button:'Preview',variant:'filled',onClick:{toast:'Preview opened'}},{dropdown:draftActions,label:'More'}],
  'Nonempty array of `button`, `iconButton` or `dropdown` children',
  'Join related actions into a compact control. Each child handles its own click. Use [segmented](segmented.md) when one option should stay selected.')
add('link','View report','Text and required `bind`: destination widget ID','Open another widget on the canvas. Escape returns to the previous page.',{bind:'report',color:'accent'})
for (const key of ['tabs','sidebar'])
  add(key,kids,'1–20 child views, matching `options` labels and numeric `bind`',
    `Select a ${key==='tabs'?'horizontal tab':'side item'} to display its child. Indices start at zero.${key==='tabs'?'':' Below `breakpoint` the choices move above the content.'}`,{bind:'tab',options:['Overview','Updates']},{tab:0})
entries.push({
  section,key:'accordion',schema:children+' and numeric `bind`',
  behavior:'Click anywhere on the heading to expand or collapse the section. Set its binding to `1` to start open, `0` to start closed. Use `ui.accordion(content).label("Heading").bind("open")` on its own or pass multiple sections to `ui.accordionGroup(...)` for a divided list. Each section keeps its own state. For dashboard summaries add `.breakpoint(600)` to show the content without a heading at widths of 600 points and above. The narrow open state is preserved.',
  state:{invites:1,roles:0,access:0},
  view:`ui.accordionGroup(
    ui.accordion(ui.text("Open Settings, choose Members, then select Invite.").color("muted"))
      .label("How do I invite a teammate?").bind("invites"),
    ui.accordion(ui.text("Owners and admins can change roles in Members.").color("muted"))
      .label("Who can change a member’s role?").bind("roles"),
    ui.accordion(ui.text("Yes. Choose Guest and select the projects to share.").color("muted"))
      .label("Can I limit access to one project?").bind("access")
  )`,
})

section = 'Feedback'
add('callout',null,text,'Choose a themed icon and color with `.tone("warning")`. Other tones are `info` (default), `error`, `success` and `neutral` (no icon). Override `color` independently. Use a neutral callout with a sender `label` for a message or `.align("center")` for an empty list. `align` accepts `start`, `center` or `end`.',{},{},{
  column:[
    {callout:'Changes stay on this device.'},
    {callout:'Two invoices need review.',tone:'warning'},
    {callout:'Enter a project name.',tone:'error'},
    {callout:'Report published.',tone:'success'},
    {callout:'Ready for review.',tone:'neutral',label:'Ana'},
    {callout:'No results found',tone:'neutral',align:'center',color:'muted'}
  ]
})
add('spinner','Loading reports',text,'Indicate work in progress. Update visibility when the work finishes.',{color:'blue'})
add('skeleton',true,'Literal `true`','Reserve a placeholder while content loads. Replace it with a patch.')
add('dialog',[{text:'Submit this draft for review? Your team will be notified.'}],children+'; `label` names the trigger. Optional `title` overrides the heading.',
  'Click the backdrop, press Escape or use × to close. Set `.dismissible(false)` to ignore backdrop clicks. Style the trigger with `.variant("primary")` or `.size("small")`. The body scrolls independently of the footer. Add optional actions with `.primary(ui.button("Save").onClick(save)).secondary("Cancel")`. The secondary action can also be a button. `actionsAlign` accepts `right` (default), `left` or `split` for opposite edges. Footer actions close the dialog after required fields and confirmations pass. Bound fields update immediately; for cancelable edits, bind inputs to draft fields and copy them on submit.',
  {label:'Review draft',title:'Submit for review',height:82,actionsAlign:'right',secondary:'Cancel',primary:{button:'Submit',onClick:{toast:'Draft submitted'}}})
add('drawer',[{input:'draft',label:'Project name',description:'Use a short name your team will recognize.'}],
  children+'; `label` names the trigger and `title` overrides the panel heading.',
  'Open a full-height flyout from the right. The body scrolls between the heading and optional footer. Use `primary` and `secondary` as in [dialog](dialog.md). `actionsAlign` accepts `right` (default), `left` or `split`. Backdrop clicks close the drawer by default. This example uses `.dismissible(false)` to keep the editor open. Escape, × and Cancel still close it. Inputs update their bindings immediately. Only Save copies the draft into the project name.',
  {label:'Edit {project}',title:'Edit project',dismissible:false,actionsAlign:'right',secondary:'Cancel',primary:{button:'Save',required:['draft'],onClick:{set:'project',to:'{draft}'}}},
  {project:'Meridian',draft:'Meridian'})
add('contextMenu',[{text:'Review the draft'},action],children+'; `label` names the trigger','Right-click or click the label to open a popover anchored to it. Press Escape or click outside to dismiss.',{label:'Review draft',height:108})
add('popover',[{text:'Rename report',size:'title'},{input:'reportName',hint:'Report name'},action],children+'; `label` names the trigger',
  'Open custom content beside the trigger. Escape or a click outside closes it. [Dropdown](dropdown.md) and [select](select.md) share this positioning and dismissal behavior.',{label:'Report options',height:160},{reportName:'December sales'})
add('hoverCard',[{text:'Review the draft'},action],children+'; `label` names the trigger',
  'This shortcut shows a label with an info icon. Hover to open the popover, then move into it to use its controls. Click or tap the label to pin it. Escape dismisses it. For a custom trigger, use `.onHover(ui.popover(content))` as in [badge](badge.md).',{label:'Review draft',height:104})
add('tooltip','Includes archived projects.',text+'; `label` names the trigger','Hover over the label to show a floating explanation. Click or tap to keep it open.',{label:'Total projects',height:48})

section = 'Fields and choices'
add('input',null,str,'Edit a single line. `hint` appears when empty. Return runs `onSubmit`. To search, bind a table’s `filter` to the same field. Try typing “Pine”.',{},{query:''},{
  column:[{input:'query',hint:'Search accounts…',description:'Search by company or city.'},{table:[['Account','City'],['Pine','Oslo'],['Halo','Lima']],filter:'query'}]
})
entries.push({
  section,key:'number',schema:num,state:{value:5},
  behavior:'Enter 12 and press Return to see an inline error. Try 5 to restore the description. The suffix stays outside the editable value. Use `min` and `max` for hard bounds; `.error()` displays feedback and leaves validation to the page.',
  view:`ui.number("value").label("Team size").min(1).max(100).suffix("seats")
    .description("Your plan includes 10 seats.")
    .error(state.value > 10 ? "Choose 10 seats or fewer, or upgrade your plan." : "")`
})
for (const [key,{behavior,value,example,argument,binding,events}] of Object.entries(integerControls)){
  entries.push({section,key,behavior,argument,binding,events,schema:`Name of an ${binding} state field`,
    detail:{[key]:'value',...example},state:{value}})
}
add('select','team',`${num}. Use 1–20 strings or an array of groups with a \`label\` and a nonempty \`options\` array (up to 512 choices across all groups).`,
  'Open the menu and type to filter by option name. Search ignores case. Use `.searchable(false)` to hide the search field. Supply strings or groups as shown below. Filtering keeps the original zero-based index across groups, skipping headings. Research is always index 2.',{
    description:'Choose the team that owns this project.',
    options:[
      {label:'Product',options:['Design','Engineering']},
      {label:'Insights',options:['Research','Analytics']},
    ],
  },{team:1})
for (const key of ['radio','segmented'])
  add(key,'team',`${num}. ${options}`,'Choose one option. The field stores its zero-based index.',choices,{team:1})
for (const [key,value,description] of [
  ['combo','','Type to filter, then select a result to replace the query.'],
  ['command','','Filter by typing. Clicking a match writes its zero-based index to the numeric binding.'],
  ['multiSelect','0,2','Toggle individual options. The field stores comma-separated zero-based indices.'],
  ['transfer','1','Click to move an item between groups. Selected indices are zero-based and comma-separated.'],
  ['reorder','1,0,2','Use the arrows to swap adjacent items. The field stores a comma-separated permutation of zero-based indices.']
]) add(key,'value',`${str}. ${options}${key==='command'?' Numeric `bind` required.':''}`,description,
  key==='command'?{...choices,bind:'index'}:choices,key==='command'?{value,index:0}:{value})
add('datePicker',null,str,'Click the field to open an anchored [calendar](calendar.md). Use ‹ and › to browse months or « and » to jump a year. Picking a day writes `YYYY-MM-DD` and fires `onChange`. Escape or a click outside cancels. An empty or invalid date shows `hint` and opens at `year` and `month` (default January 2026). Supported years: 1900–2400. Use `.reactive(false)` inside a dialog to defer refreshing the page until submission.',{},{due:'2026-12-15'},{
  column:[{datePicker:'due',label:'Due date',hint:'Choose a date'},{text:'Selected: {due}',size:'small',color:'muted'}]
})
add('dateTimePicker','start',str,'Choose a day, enter a 24-hour time (`HH:MM`) and click Apply. The field writes local `YYYY-MM-DDTHH:MM` without a time zone and fires `onChange` once. Escape or a click outside discards edits.',{label:'Starts at'},{start:'2026-12-15T14:30'})
add('dateRange','value',str,'Choose two days, in either order, to write `YYYY-MM-DD/YYYY-MM-DD` in chronological order. Browse across months between clicks. Escape or a click outside cancels.',{label:'Travel dates'},{value:'2026-12-01/2026-12-20'})
add('monthPicker','value',str,'Browse years and choose a month to write `YYYY-MM`. Escape or a click outside cancels.',{label:'Billing month'},{value:'2026-12'})
for (const [key,value,description] of [
  ['timePicker','14:30','Adjust hours and minutes. Store HH:MM.'],
  ['colorPicker','mint','Choose a semantic color. Display the result with a swatch.']
]) add(key,'value',str,description,{},{value})

section = 'Native panels'
for (const [key,value,description] of [
  ['textarea','Review the proposal','Edit plain multiline text.'],
  ['codeEditor','let total = 42','Edit monospaced text. The editor does not run code.'],
  ['richText','**Project** notes','Edit text with bold and italic Markdown formatting.'],
  ['map','37.7749,-122.4194','Pan Apple Maps and approve the center as latitude,longitude. Apple supplies map tiles.'],
  ['attachment','','Choose a local file or drop it into the browser picker. Small PNG, JPEG and WebP images have a local preview. File contents stay on your device.'],
  ['image','','Preview a local image.'],
  ['gallery','','Preview up to nine images.'],
  ['compare','','Compare two images side by side.'],
  ['pdf','','Preview a local PDF.'],
  ['audio','','Play a local audio file.'],
  ['video','','Play a local video.']
]) add(key,'value',str,`${description} Click the native launcher shown here.${value?' Apply to update the field.':' Only approved filenames enter state.'}`,{},{value})

section = 'Records'
add('table',[['Account','Revenue','Status'],['Pine','4200','Paid'],['Halo','280','Pending'],['Lotus','120','Paid']],
  '1–101 rectangular string rows, header first, 1–8 columns. Optional `options`: one of text, number, usd, status per column. `.columnDefs()` accepts width, align, sortable, searchable and custom cells per column. See [column definitions](../recipes.md#recipes-and-templates-resource-table-column-definitions) for `ui.tableColumn()` and render callbacks.',
  'Click a header to sort or a row to inspect. `bind` stores the one-based source position. Click the active row again to clear it (`0`) without changing checked rows. Numeric `page` and `sort` start at zero. `limit` sets page size. String bindings: `filter` for a query, `selection` for checked IDs, `visible` for zero-based column indices, `widths` for comma-separated weights (40–300). `expanded` needs one string per record and `bind`. `.editable(true)` enables editing cells containing a single string binding. `.rowActions(controls)` adds a final Actions column. Supply one button, icon button, dropdown or button group per record in source order.',
  {options:['text','usd','status'],bind:'row',sort:'sort',selection:'checked',page:'page',limit:2,breakpoint:460},{row:1,sort:0,checked:'1',page:0})
for (const [key,rows,description] of [
  ['keyValue',[['Owner','Ana'],['Status','Active']],'Display named properties and values.'],
  ['timeline',[['09:00','Kickoff'],['11:30','Review']],'Display events in supplied order with time markers.'],
  ['diff',[['-','Old title'],['+','New title']],'Prefix removed lines with - and added lines with + to color the changes.'],
  ['feed',[['Ana','Published the report'],['Sam','Added a comment']],'Pair each author with an update. Supply new rows through a patch.']
]) add(key,rows,'Array of 1–101 string pairs',description)
add('virtualList',Array.from({length:12},(_,i)=>`Record ${i+1}`),'1–1,000 strings and `page` naming a string offset','Scroll through a window of `limit` strings. For component rows use `ui.virtualList(items, render).itemHeight(80).height(320)` without `.page()`. For large object arrays use `ui.virtualList(items, row => ui.text(row.title)).virtual(["title"]).onItemClick(open).fillHeight()`. This creates a single display template; `open(item, index)` receives the full record and zero-based index. See the layouts guide for draggable rows.',{page:'offset',limit:4},{offset:'0'})
add('sheet','cells',`${str}. Required \`options\`: 1–6 column headings. \`columns\`: 2–6.`,
  'Edit cells stored in row order separated by pipes. `limit` sets initial rows. Up to 96 cells share 1,024 bytes. Use actions for calculations.',{options:['Item','Units','Cost'],columns:3,limit:2},{cells:'Paper|2|15|Ink|1|34'})
add('kanban','tasks','For query results or filtered data use `ui.kanban(tasks).bind(columns)` with arrays directly. Supply `.onCardMove` to save local overrides by task ID; array inputs are read-only. For automatic local moves use `ui.kanban("tasks").bind("columns")` with state field names. Tasks have `id`, `name`, optional `description` and `column` matching a column ID exactly. Supply one or more columns with `id` and `name`. Use unique nonblank string IDs within each array. External IDs can include spaces, punctuation and Unicode. Scroll to see additional cards and columns.',
  'Drag headers with `.onColumnMove(({from,to}) => ui.moveItem(state.columns,from,state.columns,to))`. Click a card with `.onCardClick((task, index) => ui.drawer(ui.text(literal(task.description || "No description"))).title(literal(task.name)).secondary("Close"))` or navigate to a linked page. The index is zero-based in the task array. For status updates use `.confirmMove("Update issue?").onCardMove(async ({task, fromColumn, toColumn}) => { if (fromColumn !== toColumn) await updateIssue(task.id, toColumn) })` with your own granted write helper. Extra fields survive moves. Escape or dropping outside cancels. `onChange` runs once after a successful changed drop. Try Manage columns in `./adria --page examples/projects.js`.',
  {bind:'columns'},{columns:[{id:'todo',name:'Backlog'},{id:'doing',name:'Active'},{id:'done',name:'Done'}],tasks:[
    {id:'keys',name:'Keyboard navigation',description:'Add shortcuts',column:'todo'},
    {id:'csv',name:'Import contacts',description:'Map CSV fields',column:'doing'},
    {id:'billing',name:'Billing history',description:'Download invoices',column:'done'}]})
add('jsonViewer','state','Literal "state" and numeric `bind`','Toggle expansion to inspect up to 250 lines of state.',{bind:'open'},{open:1,team:'Studio'})
add('console','query',`${str} and separate string output \`bind\``,'Run a PsychoScript expression with --scripts. Only the output field receives the serialized result.',{bind:'result'},{query:'6 * 7',result:''})

section = 'Charts'
for (const [key,description] of Object.entries({
  chart:'Trace the trend in sample order. Set `bind` to inspect samples by hovering or dragging.',sparkline:'Fit a trend into a compact preview.',area:'Shade the region under the trend.',
  bars:'Compare individual values. Drag to select a zero-based index via numeric `bind`.',
  histogram:'Supply precomputed bin counts. Numeric `bind` selects a bin index.',
  heatmap:'Map intensity across a grid. Set `columns` from 1 to 6.',
  pie:'Compare shares of the total as filled sectors.',donut:'Compare shares around an open center.'
})) add(key,[8,15,11,23,16,32,28,40],'2–64 unsigned integer samples or templates resolving to unsigned integers',description,
  key==='chart'?{bind:'sample',height:180,options:['Visitors']}:key==='heatmap'?{columns:4,color:'mint'}:{color:'blue'},key==='chart'?{sample:0}:{})
const series = [[12,32,20,45,38],[28,18,40,26,50]]
for (const [key,value,description] of [
  ['multiLine',series,'One row per line. Columns are successive samples.'],
  ['stackedBars',series,'One row per series. Each column stacks the series values.'],
  ['radar',series,'Each series uses at least three axes. Values follow the same axis order.'],
  ['scatter',[[10,30],[25,15],[32,40],[48,28]],'Each [x,y] pair places a point.'],
  ['bubble',[[10,30,12],[25,15,25],[32,40,8],[48,28,16]],'Use exactly [x,y,size] per bubble.'],
  ['gantt',[[0,12],[8,26],[15,32],[24,40]],'One [start,end] interval per task.'],
  ['candlestick',[[10,28,6,20],[20,36,10,14],[14,40,12,36]],'Use exactly [open,high,low,close] per interval.'],
  ['waterfall',[[15,0],[10,0],[0,8],[12,0]],'Each [gain,loss] adjusts a running total floored at zero.'],
  ['funnel',[[85,0],[62,0],[34,0],[12,0]],'Use [amount,0] for each stage in display order.'],
  ['treemap',[[50,25],[30,15],[20,8]],'Each [weight,split] defines a two-part strip.'],
  ['network',[[10,18,1],[22,35,2],[32,8,0]],'Use [x,y,neighborIndex,…] with zero-based links.']
]) add(key,value,'Rectangular matrix: 1–64 rows × 2–64 integers, each 0–1,000,000',description+' Drag to inspect with numeric `bind`.'+(value===series?' `options` supplies legend labels.':''),{bind:'sample',...(value===series?{options:['Studio','Pro']}:{})},{sample:0})
for (const key of ['progress','gauge','ring','rings'])
  add(key,key==='rings'?['{used}','50','30']:'{used}',key==='rings'?'1–5 percentage strings':'Percentage string, 0–100',
    `Display ${({progress:'a horizontal fill',gauge:'a gauge',ring:'a circular fill',rings:'concentric fills'})[key]}. Bind through a template without a percent sign.`,{color:'mint'},{used:72})

section = 'Graphics'
const line = {line:[20,80,80,20],color:'mint'}
const circle = {circle:[50,50,24],color:'lilac'}
add('canvas',[line,circle],'Nonempty array of line and circle nodes','Compose static geometry with percentage coordinates. The origin is top left.')
for (const shape of [line,circle]) {
  const key = Object.keys(shape)[0]
  add(key,null,key==='line'?'[x1,y1,x2,y2]':'[cx,cy,radius], radius >0 and ≤50','Only valid inside canvas. All coordinates are percentages from 0 to 100.',{},{},{canvas:[shape]})
}
add('drawing','points',str,'Drag to sketch. Store coordinate pairs as comma-separated text. Start empty or use a clear action to reset.',{color:'mint'},{points:'10,70,25,40,40,62,55,15,70,50,90,25'})
add('workflow','points',`${str}, 2–20 \`options\` labels and numeric \`bind\``,'Choose a step and drag to reposition it. Coordinates are comma-separated x,y percentages. Steps connect in option order.',{...choices,bind:'index'},{points:'15,40,50,70,85,30',index:0})
