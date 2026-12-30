import {integerControls,range} from './field-catalog.js'

// Shared by the component reference and the editor's completion popup.
const help = {
  overflow: ['mode','Use "menu" on ui.toolbar with a text, badge or input followed by labeled buttons. Actions that do not fit move into More, last first.'],
  sidebarWidth: ['points','Initial left pane width (120–900 points) while the split binding is 0. Dragging stores a percentage, clamped to 20–80.'],
  mobile: ['pane','Use a separate numeric state binding below the split breakpoint. Zero displays the list. Set to 1 on selection to show detail with a Back button that resets it to zero.'],
  selected: ['boolean = true','Highlight this card with an accent border and background. Derive the boolean from state; update state in onClick.'],
  wrap: ['boolean = true','Pack text, badges, buttons, toggles and menu or panel triggers by measured width, wrapping onto new lines. Incompatible with tracks.'],
  tracks: ['sizes','One size per row child: fixed points (40–1800) or flexible weights ("1fr"–"100fr"). Stack at full width if a fixed track cannot fit or a flexible track falls below minWidth.'],
  itemHeight: ['points','Fixed height for each virtual row (24–1000).'],
  virtual: ['fields','Build one template per list. Use row fields directly in text, badge or avatar. Use onItemClick for the actual record.'],
  dragHandle: ['','Only start row drags from the grip on the left.'],
  onItemClick: ['callback','Receive (item, index) on a stationary click. Return a dialog or drawer for local details.'],
  onColumnMove: ['callback','Drag headers. Reorder your columns using {id, from, to}, zero-based after removal.'],
  fillHeight: ['reserved = 180','Use window height minus reserved points (0–4096), at least 48. Overrides height. Scroll a column or sticky body independently. On split this sizes only the divider.'],
  header: ['component','Keep this component above the scrolling rows.'],
  id: ['string','Identify a list across moves and column reorders.'],
  group: ['string','Allow drops between lists sharing this group in one horizontal scroll.'],
  onMove: ['callback','Update the source and destination using {item, source, from, target, to}.'],
  onDrop: ['callback','Handle drops into this zone in place of the source move callback.'],
  preview: ['node','Set the tile shown on the canvas.'],
  compact: ['node','Set the smaller canvas view.'],
  detail: ['node','Set the focused page content.'],
  wide: ['boolean','Request a wide canvas tile.'],
  density: ['size','Default sm, md or lg size for controls on this page. Explicit size wins.'],
  onRemove: ['callback','Render a compact dismiss action with a trailing ×. Remove the record in your handler.'],
  presence: ['status','Show an online, away, busy or offline indicator.'],
  icons: ['names','Provide a Lucide icon per tab, e.g. `["lucide:house", "lucide:settings"]`. Use an empty string to omit an icon.'],
  badges: ['labels','Provide a short badge per tab. Use an empty string to omit a badge.'],
  key: ['id','Stable text ID for focus and callbacks. Up to 512 UTF-8 bytes, no ASCII controls. Unique among siblings and per callback kind across the page. Use the exact rendered script for simulation.'],
  show: ['field','Show when the numeric field equals 1, or the value set by equals.'],
  equals: ['value','Change the value that makes show pass.'],
  onHover: ['contentOrAction','Pass ui.popover(…) for a floating preview or a callback to run once per pointer entry.'],
  gap: ['points','Space between children, from 0 to 40.'],
  horizontal: ['','Scroll children sideways, keeping their widths. Use .width(points) for the default child width.'],
  width: ['points','Preferred column width, or the default child width in a horizontal scroll (40–1800).'],
  maxWidth: ['points','Upper bound for the column width (40–1800).'],
  minWidth: ['points','Wrap children when each would get less than this width (40–1800).'],
  align: ['position','Choose start, center or end.'],
  columns: ['count','Use 1–6 columns.'],
  color: ['name','Use ink, muted, accent, mint (success/green), rose (danger/red), amber (warning), blue (info), lilac or #RRGGBB.'],
  label: ['text','Visible label. Use {field} to include a state value.'],
  pad: ['points','Inside spacing, from 0 to 64.'],
  radius: ['points','Corner radius, from 0 to 60.'],
  height: ['points','Set the height in points (48–1000).'],
  breakpoint: ['points','Switch to the narrow layout below this width (200–1800).'],
  bind: ['field','Name the state field used by this component.'],
  size: ['size','Choose sm, md or lg. Use small for a content-sized trigger.'],
  icon: ['name','Leading [Lucide](https://lucide.dev/icons/) icon, e.g. `"lucide:plus"` or `"lucide:save"`.'],
  trailingIcon: ['name','Icon after the label, e.g. `"lucide:arrow-right"`.'],
  panelWidth: ['points','Preferred width from 200 to 1200 points, capped by the viewport.'],
  confirmDiscard: ['message','Ask before canceling changed edits. Confirming restores the widget state from when the panel opened.'],
  readOnly: ['boolean','Display the bound value without an editor.'],
  clearable: ['boolean','Show a clear button when the input contains text.'],
  copyable: ['boolean','Show a Copy action for the current value without units.'],
  descriptions: ['lines','Provide one line per option, in original order.'],
  validate: ['check','In ui.form, return an error string or an empty string for the bound value.'],
  email: ['','Check for a simple email address on form submission.'],
  maxLength: ['count','Reject longer values when the form is submitted.'],
  submit: ['','Run the enclosing form’s submit handler after validation.'],
  shortcut: ['letter','Focus an input with Ctrl/Command + Shift + letter. Buttons use the letter alone while the menu is open or the button is focused.'],
  precision: ['digits','Use a string binding for decimal input. Check 0–6 fractional places on form submission.'],
  weight: ['weight','Choose regular or medium.'],
  format: ['format','Use currency to display a dollar amount with two decimals.'],
  style: ['style','Choose bullets, numbered, logs or chips. Chips require a binding.'],
  variant: ['style','Choose outline (default), primary, filled, ghost, subtle or danger. Danger uses a red background and overrides color.'],
  required: ['fields','Check these state fields before continuing. Empty strings and zero fail.'],
  confirm: ['message','Prompt before running the action. Cancel leaves the action uncalled.'],
  disabled: ['field','Block clicks when this numeric field is positive.'],
  loading: ['field','Show Working… and block clicks when this numeric field is positive.'],
  onClick: ['action','Run a callback, an action object or a sequence of up to 12 actions.'],
  options: ['items','Supply the labels or configuration in display order.'],
  tone: ['level','Choose info, success, warning, error or neutral.'],
  title: ['text','Override the panel heading independently of the trigger label.'],
  dismissible: ['boolean','Pass false to ignore backdrop clicks. Escape and the close button still work.'],
  primary: ['button','Place a button in the main footer position. Defaults to the primary variant.'],
  secondary: ['buttonOrLabel','Pass a button or a label for a simple dismiss action.'],
  actionsAlign: ['position','Set footer alignment to right (default), left or split.'],
  hint: ['text','Placeholder for an empty value.'],
  description: ['text','Show help below the control. Supports {field} templates.'],
  error: ['message','Replace the description with inline feedback. An empty string restores help. Validate separately.'],
  prefix: ['text','Fixed text before the value, such as https://. Up to 48 bytes.'],
  suffix: ['text','Fixed text after the value, such as kg. Up to 48 bytes.'],
  onChange: ['action','Run after the binding changes.'],
  onCardClick: ['callback','Receive (task, index) on a click without dragging. Return ui.dialog(…) or ui.drawer(…) for details or update state and navigate.'],
  onCardMove: ['callback','Receive {task, fromColumn, toColumn, fromIndex, toIndex} on a changed drop. Column IDs are strings; positions are zero-based within each column. Bound moves commit on success. With array inputs save your own changes.'],
  confirmMove: ['message','Ask before running onCardMove, onMove or onDrop. Required for tool writes. Cancel leaves the board unchanged.'],
  onSubmit: ['action','Run on Return with the current field value in state.'],
  min: ['value','Lower bound of the control.'],
  max: ['value','Upper bound of the control.'],
  reactive: ['boolean','Pass false to skip the automatic page refresh. Explicit handlers still run.'],
  step: ['amount','Amount to change per step.'],
  year: ['year','Calendar year.'],
  disabledDates: ['dates','Up to 100 YYYY-MM-DD dates unavailable as individual days or range endpoints.'],
  sundayFirst: ['boolean','Start weeks on Sunday instead of Monday.'],
  month: ['month','Month number, from 1 (January) to 12 (December).'],
  searchable: ['boolean','Pass false to hide the search box. Filtering preserves original indexes.'],
  filter: ['field','Use this text field to filter records.'],
  sort: ['field','Store the active sort in this numeric field.'],
  page: ['field','Bind the current page to a numeric field.'],
  limit: ['rows','Show up to 1–24 rows at a time.'],
  selection: ['field','Store comma-separated one-based row IDs.'],
  visible: ['field','Read zero-based column indexes from this text field.'],
  widths: ['field','Store comma-separated column weights (40–300).'],
  editable: ['boolean','Enable inline cell editing.'],
  columnDefs: ['definitions','One object per column: width (40–300), align, sortable, searchable and optional cells in source order.'],
  expanded: ['details','Provide one detail string per record and bind the selected row.'],
  rowActions: ['controls','Add an Actions column with one button, icon button, button group or dropdown per source record.'],
}

export function modifierHelp(kind, name) {
  const control=integerControls[kind]
  if(control?.events?.[name]?.description){
    const event=control.events[name]
    return ['action',event.description+(event.arguments.length===0?' The callback reads state and receives no arguments.':'')]
  }
  if(control?.properties?.includes(name) && Object.hasOwn(range,name)){
    const {argument,default:value}=range[name]
    return [argument,`Integer, default ${value}. Use ${range.min.default} ≤ min < max ≤ ${range.max.default} and ${range.step.default} ≤ step ≤ ${range.max.default}.`]
  }
  if(kind==='accordion' && name==='breakpoint') return ['points','Choose a width from 200 to 1800 points. Below it, show a collapsible heading. At or above it, show the contents without the heading. Resizing preserves the narrow layout’s open state.']
  if(kind==='table' && name==='breakpoint') return ['points','Show each record as a stack of labeled values below this width (200–1800). Sort buttons, row actions, selection and paging keep their source indices.']
  if(['grid','statGrid','formGrid'].includes(kind) && name==='columns') return ['countOrSizes','Use 1–6 or {sm:1,md:2,lg:3}. Container thresholds are 560 and 900 points. sm is required; omitted sizes inherit. minWidth can reduce the count.']
  if(kind==='code' && name==='copyable') return ['boolean = true','Copy the complete literal text on click. Show a shortened preview above 2048 UTF-8 bytes; maximum 32768 bytes.']
  if(kind==='card' && name==='variant') return ['style','Use surface (default), outline, plain or tinted. Use color to choose the tint.']
  if(kind==='kanban' && name==='bind') return ['fieldOrColumns','Pair a task field with a column field, or pair query-derived tasks with an array of columns.']
  if(kind==='sortable' && name==='horizontal') return ['','Render a list per column. Header drags call the outer onMove with {item, id, from, to}.']
  if(kind==='records') return {
    get:['id','Find a record by ID.'],where:['field, value','Find rows with a matching field.'],
    add:['row','Append a record with a unique ID.'],edit:['id, values','Update fields other than the ID.'],
    remove:['id','Remove a record by ID.']
  }[name]
  if(kind==='tableColumn') {
    const field={
      value:['callback','Compute a cell value from (row, index).'],
      width:['points','Set the cell width from 40 to 300 points.'],
      sortable:['boolean','Allow sorting by this column.'],searchable:['boolean','Include this column in searches.'],
      render:['callback','Return a component from (value, row, index).'],
      badge:['color','Show a badge using a color or a function of (value, row, index).'],
      format:['format','Set the native table column format, such as text or usd.']
    }[name]
    if(field) return field
  }
  if(kind==='form' && name==='onSubmit') return ['callback','Validate visible fields before running the callback.']
  if(name==='minWidth' && kind==='column') return ['points','Lower bound for the column width (40–1800).']
  if(name==='onClick' && ['column','row','section','card'].includes(kind)) return ['callback','Run an action on click. Return ui.dialog(…) to show temporary details.']
  if(name==='height' && kind==='column') return ['points','Constrain the column and scroll overflowing children (48–1000).']
  if(kind==='route' && name==='title') return ['text','Set the breadcrumb title for this page.']
  if(kind==='route' && name==='child') return ['routes','Nest one or more ui.route() definitions under this page.']
  if(kind==='route' && name==='onLeave') return ['callback','Run when leaving this branch, including through a breadcrumb.']
  if(kind==="table" && name==="onChange") return ["action","Run after selecting a row, clearing it by clicking it again (bind becomes 0), or changing a bulk checkbox."]
  if(name==='required' && ['input','number'].includes(kind)) return ['message','Require a value in ui.form. Optionally supply a custom error message.']
  if(name==='size' && ['text','code'].includes(kind)) return ['size','Choose small, body, title or display.']
  if(name==='bind' && kind==='link') return ['id','Open the widget with this ID.']
  if(name==='options' && kind==='select') return ['items','Pass strings or groups with label and options. The binding stores a zero-based index.']
  if(name==='title' && kind==='page') return ['text','Name this page on the canvas.']
  return help[name]
}
