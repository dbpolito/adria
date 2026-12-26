// Compiled into the Blood worker. Handler closures never leave the VM.
function renderPage(Page, context) {
  const {state,data,event,widget,update,batch,literal} = context
  const handlers = {}
  const writes = []
  const share = (target,fields) => writes.push(update(fields,target))
  const ui = {}
  const reactive = ["slider","stepper","checkbox","toggle","switch","calendar","rating","radio","select","segmented","kanban","reorder"]
  const kinds = "text heading caption metric price hero badge status message kpi delta code markdown button iconButton link symbol avatar column row wrap flex divider space grid stack scroll card panel container section form split sticky toolbar buttonGroup appShell sidebar tabs verticalTabs navigation accordion tree dialog drawer menu overlay popover notice alert error empty callout banner tooltip input search field number slider stepper checkbox toggle switch calendar rating radio select segmented choice combo multiSelect datePicker timePicker colorPicker table records list feed timeline keyValue sheet kanban reorder pagination virtualList chart bars sparkline area multiLine stackedBars donut heatmap ring rings progress gauge canvas drawing workflow"
  for (const kind of kinds.split(" ")) {
    ui[kind] = (value,props={}) => {
      const {format,reactive:refresh=true,...options} = props
      if (kind==="metric" || kind==="kpi" || kind==="text") {
        value = format==="currency" ? "$"+Number(value).toFixed(2) : String(value)
      }
      if (refresh && reactive.includes(kind) && !options.onChange) options.onChange = {script:"mount"}
      if (refresh && kind==="number" && !options.onSubmit) options.onSubmit = {script:"mount"}
      const key = options.key
      for(const hook of ["onClick","onChange","onSubmit"]) {
        if(typeof options[hook]!=="function") continue
        if(!key) throw Error("Supply a stable key for "+hook)
        const name = hook+":"+key
        if(handlers[name]) throw Error("Duplicate handler "+name)
        handlers[name] = options[hook]
        options[hook] = {script:name}
      }
      return {[kind]:value,...options}
    }
  }
  ui.node = (kind,value,props={}) => ({[kind]:value,...props})
  ui.dashboard = (metrics,...sections) => ui.column([ui.row(metrics),...sections],{gap:20})
  ui.resourceList = (filters,grid,...footer) => ui.column([ui.toolbar(filters),grid,...footer])
  ui.resourceDetail = (title,properties,related) => ui.column([ui.heading(title),ui.keyValue(properties),related])
  ui.settings = groups => ui.column(groups.map(([label,...fields])=>ui.section(fields,{label,gap:16})),{gap:24})
  ui.masterDetail = (list,body,bind) => ui.split([list,body],{bind})
  ui.editor = (actions,document,inspector,bind) => ui.column([ui.toolbar(actions),ui.split([document,inspector],{bind})])
  ui.workspace = (bind,pages) => ui.sidebar(Object.values(pages),{bind,options:Object.keys(pages),color:"accent"})
  const render = () => Page({ui,state,data,widget,share,literal})
  let detail = render()
  if(event!=="mount") {
    if(!Object.hasOwn(handlers,event)) throw Error("Unknown component action")
    handlers[event]()
    for(const name of Object.keys(handlers)) delete handlers[name]
    detail = render()
  }
  return batch(update({detail,state,data}),...writes)
}
