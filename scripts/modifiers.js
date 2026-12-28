// Also consumed by the catalog and editor, without loading the worker.
export const pageModifiers = ["title", "color", "preview", "compact", "wide", "detail", "density"]
export const containers = [
  "row", "column", "grid", "stack", "scroll", "canvas", "card", "section", "accordion", "tabs",
  "dialog", "drawer", "popover", "contextMenu", "hoverCard", "split", "sidebar", "appShell",
  "sticky", "dropdown", "buttonGroup",
]

const common = ["key", "show", "equals", "onHover"]
const layout = [...common, "gap"]
const color = [...common, "color"]
const labeled = [...color, "label"]
const panel = [...labeled, "height", "gap"]
const decorated = ["size","icon","trailingIcon"]
const dialog = [...panel, "title", "dismissible", "variant", ...decorated, "panelWidth", "confirmDiscard", "primary", "secondary", "actionsAlign"]
const button = [...color, "variant", "required", "confirm", "disabled", "loading", "onClick"]
const change = ["onChange", "reactive"]
const field = [...labeled, "description", "error"]
const entry = [...field, "hint", "prefix", "suffix", "size", "icon", "readOnly", "copyable", "required", "validate", "onChange", "onSubmit"]
const choice = [...field, "options", ...change]
const month = [...field, "hint", "year", "month", ...change]
const days = ["disabledDates","sundayFirst"]
const date = [...month,...days]
const range = [...color, "min", "max", "step"]
const plot = [...color, "height"]
const series = [...common, "height", "bind", "options"]

export const modifiers = {
  column: [...layout, "width", "minWidth", "maxWidth", "height", "fillHeight", "onClick"],
  row: [...layout, "minWidth", "tracks", "wrap", "overflow", "align", "onClick"],
  grid: [...layout, "columns", "minWidth", "align"],
  section: [...labeled, "gap", "onClick"],
  card: [...labeled, "gap", "pad", "radius", "variant", "selected", "onClick"],
  scroll: [...layout, "height", "horizontal", "width","fillHeight","onColumnMove","confirmMove"],
  stack: common,
  appShell: [...layout, "breakpoint"],
  split: [...layout, "bind", "breakpoint", "height", "fillHeight", "sidebarWidth", "mobile", "color"],
  sticky: [...layout, "height", "fillHeight"],
  space: common,
  divider: labeled,

  text: [...common, "size", "weight", "color", "align", "format"],
  kpi: [...labeled, "pad", "radius", "format"],
  delta: [...common, "label", "pad", "radius"],
  badge: [...color,...decorated,"onRemove"],
  status: color,
  avatar: [...color,"presence"],
  swatch: [...common, "label", "pad", "radius"],
  symbol: color,
  code: [...color, "size", "align", "copyable"],
  markdown: color,
  list: [...color, "bind", "style"],

  button: [...button, ...decorated, "submit", "shortcut"],
  iconButton: [...button,"size","label"],
  dropdown: [...labeled, "variant", ...decorated, "disabled", "loading"],
  buttonGroup: [...common, "align"],
  link: [...color, "bind", "align"],
  tabs: [...layout, "color", "bind", "options", "icons", "badges"],
  sidebar: [...layout, "color", "bind", "options", "icons", "badges", "breakpoint"],
  accordion: [...labeled, "gap", "bind", "breakpoint"],
  callout: [...labeled, "tone", "align"],
  spinner: color,
  skeleton: color,
  dialog,
  drawer: dialog,
  contextMenu: panel,
  popover: [...panel, "variant", ...decorated],
  hoverCard: panel,
  tooltip: [...labeled, "height"],

  input: [...entry,"clearable","email","maxLength","shortcut"],
  number: [...entry, "min", "max", "reactive","precision"],
  slider: [...range, ...change],
  stepper: [...range, "label", ...change],
  pagination: range,
  rating: [...color, ...change],
  calendar: [...color, "year", "month", ...days, ...change],
  checkbox: [...labeled, ...change],
  switch: [...labeled, ...change],
  toggle: [...labeled, "variant", ...change],
  select: [...choice, "searchable","descriptions","size","validate"],
  radio: choice,
  segmented: choice,
  combo: [...field, "options", "hint"],
  command: [...field, "options", "hint", "bind"],
  multiSelect: [...field, "options"],
  transfer: [...field, "options"],
  reorder: choice,
  datePicker: date,
  dateTimePicker: date,
  timePicker: field,
  colorPicker: [...common, "label", "description", "error"],
  textarea: labeled,
  codeEditor: labeled,
  richText: labeled,
  dateRange: date,
  monthPicker: month,
  map: labeled,
  attachment: labeled,
  image: labeled,
  gallery: labeled,
  compare: labeled,
  pdf: labeled,
  audio: labeled,
  video: labeled,

  table: [...color, "options", "filter", "sort", "bind", "page", "limit", "breakpoint",
    "selection", "visible", "widths", "editable", "expanded", "columnDefs", "rowActions", "onChange"],
  keyValue: color,
  timeline: color,
  diff: common,
  feed: color,
  virtualList: [...color, "page", "limit"],
  sheet: [...common, "label", "options", "columns", "limit"],
  kanban: [...common, "label", "bind", "onCardClick", "onCardMove", "confirmMove","onColumnMove","fillHeight", ...change],
  jsonViewer: [...color, "bind", "height"],
  console: [...common, "bind"],

  chart: [...plot, "bind", "options"],
  sparkline: color,
  area: plot,
  bars: [...plot, "bind"],
  histogram: [...plot, "bind"],
  heatmap: [...plot, "columns"],
  pie: plot,
  donut: plot,
  multiLine: series,
  stackedBars: series,
  radar: series,
  scatter: series,
  bubble: series,
  gantt: series,
  candlestick: series,
  waterfall: series,
  funnel: series,
  treemap: series,
  network: series,
  progress: color,
  gauge: plot,
  ring: color,
  rings: color,
  canvas: common,
  line: ["key", "show", "equals", "color"],
  circle: ["key", "show", "equals", "color"],
  drawing: plot,
  workflow: [...plot, "options", "bind"],
}

// JavaScript helpers share the editor and guide catalog, but have no new
// native wire kinds. Keep their fluent methods separate from the worker map.
const listMethods=["key","id","group","header","width","height","itemHeight","onMove","onDrop","confirmMove","dragHandle","fillHeight"]
export const helperModifiers={
  tokens:[],container:modifiers.column,pageHeader:modifiers.column,statGrid:modifiers.grid,
  action:modifiers.button,filters:modifiers.column,dataGrid:modifiers.column,bulkActions:[],
  recordDetail:modifiers.column,recordForm:modifiers.column,resource:modifiers.column,
  formGrid:modifiers.grid,toolbar:modifiers.row,queryView:[],
  toCents:[],percentCents:[],formatCents:[],toCSV:[],fromCSV:[],
  sortable:[...listMethods,"virtual","onItemClick","horizontal"],dropZone:listMethods,draggable:[],moveItem:[],
  component:[],records:["get","where","add","edit","remove"],
  accordionGroup:modifiers.column,emptyState:modifiers.card,
  form:[...modifiers.column,"onSubmit"],decimal:modifiers.number,
  breadcrumbs:modifiers.row,kbd:modifiers.badge,descriptionList:modifiers.keyValue,
  avatarGroup:modifiers.row,tree:modifiers.column,panels:modifiers.split,
  verticalTabs:modifiers.sidebar,notifications:[],wizard:modifiers.column,repeater:modifiers.column,
  tagsInput:modifiers.column,commandPalette:modifiers.column,resourceTable:[],
  tableColumn:["label","format","value","width","align","sortable","searchable","render","badge"],
  pages:[],routes:[],route:["title","onLeave","child"],
  searchSelect:modifiers.column,notice:modifiers.card,datePresets:modifiers.buttonGroup,
  dashboard:modifiers.column,responsive:modifiers.row,resourceList:modifiers.column,
  resourceDetail:modifiers.column,settings:modifiers.column,masterDetail:modifiers.split,
  editor:modifiers.column,workspace:modifiers.sidebar
}
