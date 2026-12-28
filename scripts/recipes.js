// Embedded inside renderPage. These helpers return ordinary Kit nodes.
const safe = value => literal ? literal(value) : String(value)
const listOf = items => items.length===1 && Array.isArray(items[0]) ? items[0] : items
const design={space:{xs:4,sm:8,md:12,lg:20,xl:28},type:{caption:"small",body:"body",heading:"title",hero:"display"},
  color:{primary:"accent",secondary:"muted",positive:"success",negative:"danger",warning:"warning",text:"ink"}}
ui.tokens=()=>JSON.parse(JSON.stringify(design))
ui.container=(...children)=>ui.column(...children).maxWidth(960).gap(design.space.lg)
ui.pageHeader=(title,{description,breadcrumbs,actions=[]}={})=>ui.column(
  breadcrumbs?.length?ui.breadcrumbs(breadcrumbs):null,
  actions.length?ui.toolbar(title,actions).overflow((typeof title==="string"||title.node?.text||title.node?.badge||title.node?.input)&&actions.every(a=>!a||a.node?.button)?"menu":undefined):ui.text(title).size(design.type.heading),
  description?ui.text(description).color(design.color.secondary):null
).gap(design.space.sm)
ui.statGrid=(...metrics)=>ui.grid(listOf(metrics).map(item=>isComponent(item)?item:
  ui.kpi(safe(item[1])).label(safe(item[0])))).columns(Math.min(4,listOf(metrics).length)).minWidth(136).gap(design.space.md)
ui.action=(label,run,options={})=>{
  const button=ui.button(label).onClick(run)
  for(const field of ["key","variant","icon","disabled","loading","confirm","shortcut"])
    if(options[field]!==undefined) button[field](options[field])
  return button
}
ui.filters=(search,choices=[],page)=>{
  const reset=()=>{if(page) state[page]=0}
  const controls=[ui.input(search).label("Search").clearable().onChange(reset)]
  const active=[]
  function chip(key,title,empty){
    active.push(ui.badge(safe(title)).onRemove(()=>{state[key]=empty;reset()}))
  }
  if(state[search]) chip(search,state[search],"")
  for(const [key,label,options] of choices){
    controls.push(ui.select(key).label(label).options(options).onChange(reset))
    if(state[key]) chip(key,label+": "+options[state[key]],0)
  }
  return ui.column(ui.grid(controls).columns(Math.min(4,controls.length)).minWidth(168),
    active.length?ui.row(active).wrap().gap(6):null).gap(design.space.sm)
}
ui.dataGrid=(rows,columns,options={})=>{
  const {search,filters=[],...config}=options
  if(columns.length>=4 && config.breakpoint===undefined) config.breakpoint=columns.length*112
  const data=ui.resourceTable(rows,columns.map(c=>typeof c==="string"?ui.tableColumn(c):c),
    search?{...config,filter:search}:config)
  return ui.column(search?ui.filters(search,filters,config.page):null,data)
}
ui.bulkActions=(rows,selection,actions)=>{
  const selected=state[selection]?state[selection].split(",").map(i=>rows[Number(i)-1]):[]
  if(selected.some(r=>!r)) throw Error("Stale table selection")
  return selected.length?ui.buttonGroup(actions.map(({label,run,...options})=>
    ui.action(label,()=>run(selected),options))):ui.text("Select rows for bulk actions").color("muted")
}
ui.recordDetail=(title,groups,...actions)=>ui.column(ui.pageHeader(title,{actions}),
  ...Object.entries(groups).map(([label,values])=>ui.card(ui.descriptionList(values)).label(label)))
ui.recordForm=(fields,save,cancel)=>ui.form(ui.formGrid(fields),
  ui.buttonGroup(cancel?ui.action("Cancel",cancel):null,ui.button("Save").variant("primary").submit())
).maxWidth(760).gap(design.space.lg).onSubmit(save)

// Route edits through a draft. Field descriptors map record keys to
// independent text bindings; never serialize the selected row as its ID.
ui.resource=(source,fields,{mode="mode",selected="selected",search,page,sort,newId}={})=>{
  const local=typeof source==="string"?ui.records(source):null
  const spec=Object.entries(fields)
  if(!spec.length || spec.length>8 || spec.some(([key,binding])=>
      ["id","__proto__","constructor","prototype"].includes(key) || typeof state[binding]!=="string") ||
      new Set([mode,selected,...Object.values(fields)]).size!==spec.length+2 ||
      !["","new","edit"].includes(state[mode]) || !Object.hasOwn(state,selected))
    throw Error("Use 1–8 text fields, distinct draft bindings, a mode string and a selected ID binding")
  const close=()=>{state[mode]="";for(const [,binding] of spec) state[binding]=""}
  const open=row=>{
    state[mode]=row?"edit":"new"
    if(row) state[selected]=row.id
    for(const [key,binding] of spec) state[binding]=row?.[key]??""
  }
  const remove=id=>{
    if(local) local.remove(id)
    else source.where("id",id).delete()
    if(page) state[page]=0
  }
  if(state[mode]){
    const edit=state[mode]==="edit",id=state[selected]
    return ui.recordForm(spec.map(([key,binding])=>ui.input(binding).label(key).required()),()=>{
      const values=Object.fromEntries(spec.map(([key,binding])=>[key,state[binding].trim()]))
      if(edit){
        if(local) local.edit(id,values)
        else source.where("id",id).update(values)
      }else if(local){
        if(!newId) throw Error("Supply newId(rows) for state records")
        local.add({...values,id:newId(local.rows)})
      }else source.insert(values)
      close()
    },close)
  }
  return ui.column(ui.buttonGroup(ui.action("Add",()=>open(null),{variant:"primary"})),
    ui.dataGrid(local?local.rows:source,Object.keys(fields),{search,page,sort,rowActions:row=>
      ui.buttonGroup(ui.action("Edit",()=>open(row)),ui.action("Delete",()=>remove(row.id),
        {variant:"danger",confirm:"Delete this record?"}))}))
}
// Keep records and callbacks in the VM. Only the component trees and integer
// positions cross the worker boundary. A horizontal scroll owns one drag scope.
const componentList=(items,render,sortable)=>{
  if(!Array.isArray(items) || typeof render!=="function") throw Error("Expected an array and a row renderer")
  const builder=ui.scroll()
  builder.list={items,render,sortable}
  builder.dragHandle=()=>{builder.list.handle=true;return builder}
  builder.virtual=fields=>{builder.list.fields=fields ?? Object.keys(items[0] ?? {});return builder}
  for(const prop of ["id","group","header","itemHeight","onMove","onDrop","onItemClick"])
    builder[prop]=value=>{builder.list[prop]=value;return builder}
  return builder
}
ui.moveItem=(source,from,target,to)=>{
  if(!Array.isArray(source) || !Array.isArray(target) || !Number.isInteger(from) || !Number.isInteger(to) ||
    from<0 || from>=source.length || to<0 || to>target.length-(source===target?1:0)) throw Error("Invalid move indices")
  const [item]=source.splice(from,1)
  target.splice(to,0,item)
  return item
}
const stringsList=ui.virtualList
ui.virtualList=(items,...args)=>typeof args[0]==="function" ?
  componentList(items,args[0],false) : stringsList(items,...args)
ui.sortable=(items,render)=>typeof items==="string" && render===undefined ?
  boundList(items) : componentList(items,render,true)
ui.kanban=(field,...extra)=>{
  if(extra.length) invalidProps("kanban")
  return typeof field==="string" ? ui.sortable(field) : boundList(field)
}
// Stage the reorder in the worker. An exception or rejected tool call discards
// this snapshot, so no client needs to undo an optimistic database write.
function cardMove(options,handler,after) {
  return (source,fromIndex,target,toIndex)=>{
    const data=options.kanban
    const tasks=data.tasks ?? state[data],columns=data.columns ?? state[options.bind]
    const lanes=columns.map(()=>[])
    const index=new Map(columns.map((column,i)=>[column.id,i]))
    for(const task of tasks) lanes[index.get(task.column)].push(task)
    let task=lanes[source]?.[fromIndex]
    if(!task || !lanes[target] || toIndex>lanes[target].length-(source===target?1:0) ||
       (source===target && fromIndex===toIndex)) throw Error("Invalid Kanban move")
    const fromColumn=task.column,toColumn=columns[target].id
    if(data.tasks) task={...task,column:toColumn}
    else {
      ui.moveItem(lanes[source],fromIndex,lanes[target],toIndex)
      task.column=toColumn
      tasks.length=0
      for(const lane of lanes) for(const row of lane) tasks.push(row)
    }
    const result=handler({task,fromColumn,toColumn,fromIndex,toIndex})
    if(typeof after==="function") return result?.then ? result.then(()=>after()) : after()
    return result
  }
}
ui.draggable=(item,view)=>{
  if(!isComponent(view)) throw Error("Expected a draggable component")
  return {item,view}
}
ui.dropZone=(id,...children)=>{
  const rows=listOf(children)
  return ui.sortable(rows.map(row=>row.item),(_,i)=>rows[i].view).id(id)
}
function compileLists(node,children) {
  const ids=new Set()
  const lists=children.map((child,i)=>{
    if(!child.list) throw Error("Use only lists inside a sortable horizontal scroll")
    const l=child.list
    if(node!==child.node) child.parentList=true
    const id=l.id ?? child.node.key ?? String(i)
    if(typeof id!=="string" || !id.trim() || ids.has(id)) throw Error("Use a unique string ID per list")
    ids.add(id)
    if(l.header!==undefined && !isComponent(l.header)) throw Error("Expected a list header component")
    if(l.group!==undefined && (typeof l.group!=="string" || !l.group.trim())) throw Error("Expected a nonempty group")
    for(const fn of [l.onMove,l.onDrop,l.onItemClick]) if(fn!==undefined && typeof fn!=="function") throw Error("Expected a list callback")
    return {...l,id}
  })
  for(const [prop,fallback] of [["itemHeight",88],["height",360],["width",260]]) {
    const values=children.map(c=>prop==="itemHeight"?c.list.itemHeight:c.node[prop]).filter(v=>v!==undefined)
    if(values.some(v=>v!==values[0])) throw Error("Use the same "+prop+" for grouped lists")
    if(prop!=="width" || children.length>1 || node.horizontal) node[prop] ??= values[0] ?? fallback
  }
  node.scroll=[]
  for(const prop of ["confirmMove","fillHeight"]) for(const child of children) {
    const value=child.node[prop]
    if(value===undefined) continue
    if((node[prop]??value)!==value) throw Error("Use the same "+prop+" for grouped lists")
    node[prop]=value
  }
  node.lists=lists.map(({items,render,id,header,group="",sortable,fields,handle})=>{
    const list={id,header,group,sortable,handle}
    if(fields!==undefined) {
      if(!Array.isArray(fields) || fields.some(k=>typeof k!=="string")) throw Error("Use an array of virtual field names")
      const row=Object.create(null)
      fields.forEach((key,i)=>row[key]="@row:"+i)
      if(items.length) {
        const start=pending.length
        list.template=render(row)
        if(!isComponent(list.template) || pending.slice(start).some(b=>b.node.onClick)) throw Error("Use a virtual template with onItemClick on the list")
      }
      list.items=items.map(item=>fields.map(k=>safe(item[k]??"")))
    } else {
      list.items=items.map((item,index)=>render(item,index))
      if(!list.items.every(isComponent)) throw Error("Return a component for every list item")
    }
    return list
  })
  if(lists.some(l=>l.onItemClick)) node.onItemClick=(col,row)=>{
    const list=lists[col]
    if(!list || !Object.hasOwn(list.items,row)) throw Error("Invalid list row")
    return list.onItemClick?.(list.items[row],row)
  }
  if(lists.some(l=>l.onMove || l.onDrop)) node.onMove=(source,from,target,to)=>{
    const a=lists[source],b=lists[target]
    if(!a?.sortable || !b?.sortable || (a===b && from===to) || (a!==b && (!a.group || a.group!==b.group)) ||
       !Object.hasOwn(a.items,from) || to>b.items.length-(a===b?1:0)) throw Error("Invalid list move")
    const move=b.onDrop ?? a.onMove
    if(!move) throw Error("Register onMove on the source or onDrop on the destination")
    return move({item:a.items[from],source:a.id,from,target:b.id,to})
  }
}
// Only build the active view. Each ancestor unwinds the same callbacks as Back.
ui.pages = root => {
  const path=[]
  let view=root
  while(true) {
    const next=view.children?.filter(child=>child.when) ?? []
    if(!next.length) break
    if(next.length>1 || path.length>=8) throw Error("Choose one child page per level, up to eight deep")
    view=next[0]
    if(!view.title || typeof view.back!=="function") throw Error("Child pages need title and back")
    path.push(view)
  }
  const node=view.render()
  if(!isComponent(node)) throw Error("Page render must return a UI node")
  if(path.length) node.node.trail=path.map((child,i)=>{
    handlers["back:"+i]=()=>{
      for(let j=path.length-1;j>=i;j--) path[j].back()
    }
    return String(child.title)
  })
  return node
}
ui.route = (name,render) => {
  if(typeof name!=="string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ||
    ["__proto__","constructor","prototype"].includes(name) || typeof render!=="function")
    throw Error("Use ui.route(name, Page) with an identifier and a page function")
  const definition={name,render,title:name[0].toUpperCase()+name.slice(1),children:[]}
  const builder={
    definition,
    title(value){definition.title=value;return builder},
    onLeave(fn){definition.leave=fn;return builder},
    child(...pages){definition.children.push(...pages);return builder}
  }
  return builder
}
ui.routes = (field,...roots) => {
  const route={}
  const targets=new Map()
  const aliases=new Map()
  const nested=roots[0]?.definition?.children!==undefined
  const routes=nested?{}:roots[0]
  function add(builder,branch,parent,depth) {
    if(depth>8) throw Error("Routes support up to eight child levels")
    if(!builder?.definition) throw Error("Expected a ui.route()")
    const page=builder.definition
    const key=page.name
    const name=parent?parent+"."+key:key
    if(Object.hasOwn(routes,name)) throw Error("Duplicate route "+name)
    routes[name]={...page,parent}
    const ref=branch[key]={}
    targets.set(ref,name)
    // Previously saved flat routes can still open a uniquely named child.
    aliases.set(key,aliases.has(key)?null:name)
    for(const child of page.children) add(child,ref,name,depth+1)
  }
  if(nested) for(const root of roots) add(root,route,"",0)
  function resolve(target) {
    const key=typeof target==="string"?target:targets.get(target)
    if(key && Object.hasOwn(routes,key)) return key
    if(aliases.get(key)) return aliases.get(key)
    throw Error("Unknown or ambiguous page route: "+key)
  }
  const path=[]
  const go = target => {
    const name=resolve(target)
    if(nested) for(let i=path.length-1;i>=0;i--) {
      const current=path[i].name
      if(name===current || name.startsWith(current+".")) break
      routes[current].leave?.()
    }
    state[field]=name
  }
  let name=resolve(state[field])
  while(true) {
    if(!Object.hasOwn(routes,name) || path.length>8) throw Error("Invalid page route")
    const page=routes[name]
    const back=()=>{
      if(page.parent) state[field]=resolve(page.parent)
      page.leave?.()
    }
    path.unshift({name,title:page.title,back,when:true,render:()=>page.render({ui,state,literal,route,go,back,db,tools,query,search,notify})})
    if(!page.parent) break
    name=page.parent
  }
  for(let i=1;i<path.length;i++) path[i-1].children=[path[i]]
  return ui.pages(path[0])
}
ui.component = render => (props={}) => {
  const node=render(props,{ui,state,literal,db,notify})
  if(!isComponent(node)) throw Error("Custom components must return a UI node")
  return node
}
ui.records = name => {
  const rows=state[name]
  if(!Array.isArray(rows)) throw Error("Expected an array in state."+name)
  const valid=id=>typeof id==="string" && id.trim()!=="" || Number.isSafeInteger(id)
  const ids={}
  for(const row of rows) {
    const key=typeof row?.id+":"+row?.id
    if(!valid(row?.id) || ids[key]) throw Error("Each "+name+" record needs a unique id")
    ids[key]=true
  }
  const get=id=>rows.find(row=>row.id===id)
  return {
    rows,get,
    where:(field,value)=>rows.filter(row=>row[field]===value),
    add(row) {
      if(!valid(row?.id) || get(row.id)) throw Error("Missing or duplicate id in "+name)
      if(rows.length>=100) throw Error("Only 100 records fit in "+name)
      rows.push(row)
    },
    edit(id,values) {
      const row=get(id)
      if(!row) throw Error("Unknown id in "+name)
      for(const key of Object.keys(values)) {
        if(["id","constructor","prototype","__proto__"].includes(key)) throw Error("Reserved field: "+key)
        row[key]=values[key]
      }
    },
    remove(id) {
      const at=rows.indexOf(get(id))
      if(at<0) throw Error("Unknown id in "+name)
      rows.splice(at,1)
    }
  }
}
let failedForm
let formIndex = 0

function fieldError(node,rules) {
  const value = state[node.input ?? node.number ?? node.select]
  const text = String(value ?? "").trim()
  if(node.error) return node.error
  if(!text && rules.required) return typeof rules.required==="string" ? rules.required : "This field is required."
  if(rules.maxLength!==undefined && String(value).length>rules.maxLength)
    return "Use at most "+rules.maxLength+" characters."
  if(text && rules.email) {
    const parts = text.split("@")
    if(parts.length!==2 || !parts[0] || parts[1].split(".").length<2 ||
        parts[1].split(".").includes("") || text.includes(" ")) return "Enter a valid email address."
  }
  if(text && rules.precision!==undefined) {
    const digits = rules.precision
    const parts = (text.startsWith("-") ? text.slice(1) : text).split(".")
    if(!Number.isInteger(digits) || digits<0 || digits>6) throw Error("Precision must be 0–6")
    if(parts.length>2 || !parts[0] || parts[1]==="" || (parts[1] ?? "").length>digits ||
        parts.join("").split("").some(c=>!"0123456789".includes(c)))
      return "Enter a number with up to "+digits+" decimal places."
    if(Number(text)<node.min || Number(text)>node.max) return "Outside the allowed range."
  }
  return rules.validate ? rules.validate(value) : ""
}

ui.form = (...children) => {
  const form = ui.column(...children)
  const index = formIndex++
  form.onSubmit = save => {
    const fields = []
    const targets = []
    function visit(builder,visible=true) {
      const node = builder.node
      if(node.show && state[node.show] !== (node.equals ?? 1)) visible=false
      if(builder.rules?.submit) targets.push(builder)
      if(node.input || node.number || node.select) {
        const error = visible ? fieldError(node,builder.rules ?? {}) : ""
        fields.push({node,error})
        if(failedForm===index && error) node.error=error
      }
      for(const kind of ["row","column","section","grid","card","scroll","stack","buttonGroup"])
        if(node[kind]) for(const child of node[kind]) visit(child,visible)
      for(const kind of ["tabs","sidebar"]) if(node[kind])
        node[kind].forEach((child,i)=>visit(child,visible && i===state[node.bind]))
    }
    visit(form)
    const submit = () => {
      if(fields.some(field=>field.error)) failedForm=index
      else save()
    }
    for(const {node} of fields) if(!node.select && !node.readOnly && !node.onSubmit) node.onSubmit=submit
    for(const button of targets) {
      if(button.node.onClick) throw Error("Use either submit or onClick")
      button.onClick(submit)
    }
    return form
  }
  return form
}

ui.decimal = (name,digits=2) => ui.number(name).precision(digits)
ui.formGrid = (...fields) => ui.grid(...fields).columns(2).minWidth(200).gap(12)
ui.toolbar = (title,...actions) => ui.row(isComponent(title)?title:ui.text(title).size("title"),
  ui.space(true),...listOf(actions)).gap(8).minWidth(112)

// Parse the original decimal digits. Keep intermediate products out of
// floating point, and never send a BigInt across the JSON boundary.
const decimalParts=(value,places)=>{
  const text=String(value).trim()
  if(text.length>24 || !/^(?:\d+|\d*\.\d+)$/.test(text)) return null
  const [whole,fraction=""]=text.split(".")
  if(fraction.length>places) return null
  return [BigInt(whole+fraction),10n**BigInt(fraction.length)]
}
const roundedCents=(amount,scale)=>{
  const n=Number((amount+scale/2n)/scale)
  return Number.isSafeInteger(n)?n:null
}
// Array rows avoid implicit type conversion and untrusted object keys.
const checkRows=rows=>{
  if(!Array.isArray(rows) || !rows.length || rows.length>101 || !rows[0]?.length ||
    rows[0].length>32 || rows.some(r=>!Array.isArray(r) || r.length!==rows[0].length))
    throw Error("Expected 1–101 equal rows with 1–32 columns")
  return rows
}
ui.toCSV=rows=>checkRows(rows).map(row=>row.map(value=>{
  if(typeof value!=="string" && !Number.isFinite(value)) throw Error("Expected text or a number")
  return '"'+String(value).replace(/"/g,'""')+'"'
}).join(",")).join("\r\n")
ui.fromCSV=text=>{
  if(typeof text!=="string" || text.length>32768) throw Error("Expected CSV text up to 32768 characters")
  const rows=[]
  let row=[],field="",quoted=false,closed=false
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){
      if(c!=='"') field+=c
      else if(text[i+1]==='"'){field+=c;i++}
      else {quoted=false;closed=true}
    }else if(c==="," || c==="\r" || c==="\n"){
      row.push(field);field="";closed=false
      if(c!==","){
        rows.push(row);row=[]
        if(c==="\r" && text[i+1]==="\n") i++
      }
    }else if(closed || c==='"' && field) throw Error("Unexpected CSV quote or trailing text")
    else if(c==='"') quoted=true
    else field+=c
  }
  if(quoted) throw Error("Unclosed CSV quote")
  if(field || closed || row.length) rows.push([...row,field])
  return checkRows(rows)
}
ui.toCents=(price,quantity="1")=>{
  const p=decimalParts(price,2),q=decimalParts(quantity,6)
  return p && q ? roundedCents(p[0]*q[0]*100n,p[1]*q[1]) : null
}
ui.percentCents=(cents,percent)=>{
  const p=decimalParts(percent,6)
  return p && Number.isSafeInteger(cents) && cents>=0 ? roundedCents(BigInt(cents)*p[0],100n*p[1]) : null
}
ui.formatCents=(cents,symbol="$")=>{
  if(!Number.isSafeInteger(cents)) throw Error("Expected integer cents")
  const digits=String(Math.abs(cents)).padStart(3,"0")
  return (cents<0?"-":"")+symbol+digits.slice(0,-2)+"."+digits.slice(-2)
}
ui.queryView=(result,render,empty="No records")=>{
  if(!result) return ui.callout("Connection unavailable").tone("warning")
  if(result.error) {
    const stale=result.stale && result.data!=null
    return ui.column(ui.callout(safe((stale?"Showing cached data. ":"")+result.error)).tone(stale?"warning":"error"),
      ui.button("Retry").onClick(()=>result.refresh()),
      stale?ui.queryView({data:result.data},render,empty):null)
  }
  if(result.loading && result.data===undefined) return ui.skeleton(true)
  if(result.data==null || Array.isArray(result.data) && !result.data.length)
    return isComponent(empty)?empty:ui.emptyState(empty,"")
  return render(result.data)
}
ui.datePresets = (binding,items) => ui.buttonGroup(items.map(([title,value])=>
  ui.button(title).variant("filled").onClick(()=>state[binding]=value)))
ui.notice = (message,undo,progress) => ui.card(
  ui.text(message),
  ...(progress===undefined ? [] : [ui.progress(String(progress))]),
  ...(undo ? [ui.button("Undo").size("small").onClick(undo)] : [])
).gap(6).pad(12)
ui.breadcrumbs = (...items) => ui.row(listOf(items).flatMap((item,i)=>
  [...(i ? [ui.text("›").color("muted")] : []),isComponent(item) ? item : ui.text(item)])).gap(6)
ui.kbd = keys => ui.badge(keys).size("sm").color("muted")
ui.descriptionList = rows => ui.keyValue(Array.isArray(rows) ? rows : Object.entries(rows).map(([k,v])=>[k,safe(v)]))
ui.avatarGroup = names => ui.row(names.map(name=>ui.avatar(safe(name.trim().split(" ").filter(Boolean).slice(0,2).map(s=>s[0]).join("").toUpperCase())))).gap(4)
ui.tree = items => ui.column(items.map(item=>item.children?.length ?
  ui.accordion(ui.tree(item.children)).bind(item.bind).label(item.label) :
  item.content ?? ui.text(item.label))).gap(4)
ui.panels = (binding,left,right) => ui.split(left,right).bind(binding)
ui.verticalTabs = ui.workspace
ui.notifications = (rows,...actions) => rows.length ?
  ui.column(ui.feed(rows),...actions) : ui.emptyState("All caught up","No unread notifications.")
ui.wizard = (binding,steps,finish) => {
  const at = state[binding]
  const [title,content] = steps[at]
  return ui.column(ui.text("Step "+(at+1)+" of "+steps.length).color("muted"),
    ui.progress(String(Math.round((at+1)*100/steps.length))),
    ui.form(ui.section(content).label(title),ui.buttonGroup(
      ...(at ? [ui.button("Back").onClick(()=>state[binding]--)] : []),
      ui.button(at===steps.length-1 ? "Finish" : "Next").variant("primary").submit()
    )).onSubmit(()=>{ if(at===steps.length-1) finish(); else state[binding]++ }))
}
ui.repeater = (rows,render,add) => ui.column(
  ...rows.map((row,index)=>ui.card(render(row,index),ui.buttonGroup(
    ...(index ? [ui.button("Move up").onClick(()=>rows.splice(index-1,0,rows.splice(index,1)[0]))] : []),
    ui.button("Remove").variant("danger").confirm("Remove this item?").onClick(()=>rows.splice(index,1))
  ))),ui.button("Add item").icon("plus").onClick(add))
ui.tagsInput = (name,draft) => {
  const tags = state[name]
  const add = () => {
    const value = state[draft].trim()
    if(value && !tags.includes(value)) tags.push(value)
    state[draft]=""
  }
  return ui.column(ui.row(ui.input(draft).hint("Add tag").onSubmit(add),ui.button("Add").onClick(add)),
    ...(tags.length ? [ui.buttonGroup(tags.map((tag,i)=>ui.button(safe(tag)).variant("filled").trailingIcon("xmark")
      .onClick(()=>tags.splice(i,1))))] : []))
}
ui.commandPalette = (query,commands) => {
  const matches = commands.filter(command=>command[0].toLowerCase().includes(state[query].trim().toLowerCase()))
  return ui.column(ui.input(query).hint("Find a command…").shortcut("k").clearable(true).onChange(()=>{})
    .onSubmit(()=>{if(matches.length) matches[0][1]()}),
    ...(matches.length ? matches.map(([title,action])=>ui.button(title).variant("ghost").onClick(action)) :
      [ui.text("No matching commands").color("muted")]))
}
ui.searchSelect = (query,selection,search) => {
  const matches=search(state[query]).slice(0,20)
  return ui.column(ui.input(query).hint("Search options").clearable().onChange(()=>{}),
    ...(matches.length ? matches.map(([id,label])=>
      ui.button(safe(label)).variant(state[selection]===id ? "filled" : "ghost")
        .onClick(()=>state[selection]=id)) : [ui.text("No results").color("muted")])
  ).gap(4)
}

ui.tableColumn = field => {
  const column = {field}
  const builder = {column}
  for(const key of ["label","format","value","width","align","sortable","searchable","render"])
    builder[key] = value => { column[key]=value ?? true; return builder }
  builder.badge = color => builder.render((value,row,i)=>
    ui.badge(safe(value)).color(typeof color==="function" ? color(value,row,i) : color ?? "accent"))
  return builder
}
// Row and bulk callbacks use source records, even after a native sort or filter.
ui.resourceTable = (rows,columns,options={}) => {
  if(rows?.refresh && typeof rows.refresh==="function") {
    if(rows.stale && Array.isArray(rows.data)) return ui.queryView(rows,data=>ui.resourceTable(data,columns,options))
    if(rows.error) return ui.callout(safe(rows.error)).tone("error")
    if(rows.loading && rows.data===undefined) return ui.skeleton(true)
    rows=rows.data
  }
  if(options.loading) return ui.skeleton(true)
  if(options.error) return ui.callout(safe(options.error)).tone("error")
  const fields = columns.map(c=>c.column ?? c)
  let totalRows
  if(rows?.get) {
    if(options.page) {
      if(options.selection) throw Error("Use an array for positional bulk selection")
      const search=state[options.filter]
      const keys=fields.filter(c=>c.searchable!==false).map(c=>c.field)
      if(search && keys.length) rows=rows.search(keys,search)
      const sort=state[options.sort]
      const col=fields[Math.floor((sort-1)/2)]
      if(col && col.sortable!==false) rows=rows.orderBy(col.field,sort%2?"asc":"desc")
      totalRows=rows.count()
      const limit=options.limit??8
      const page=Math.min(state[options.page]??0,Math.max(0,Math.ceil(totalRows/limit)-1))
      rows=rows.limit(limit).offset(page*limit)
    }
    rows=rows.get()
  }
  if(!Array.isArray(rows) || rows.length>100) throw Error("resourceTable expects up to 100 records")
  if(!columns.length || columns.length>8) throw Error("resourceTable expects 1–8 columns")
  if(options.actions && !options.bind) throw Error("Row actions need a bind field")
  if(options.bulkActions && !options.selection) throw Error("Bulk actions need a selection field")
  if(!rows.length) return options.empty ?? ui.emptyState("No records","")
  const defs = fields.map(({width,align,sortable,searchable,render})=>
    ({width,align,sortable,searchable,cells:render ? [] : undefined}))
  const table = ui.table([fields.map(c=>c.label ?? c.field),
    ...rows.map((row,i)=>fields.map((c,j)=>{
      const value = c.value ? c.value(row,i) : row[c.field] ?? ""
      if(c.render) {
        const cell = c.render(value,row,i)
        if(!isComponent(cell)) throw Error("Column render must return a UI node")
        defs[j].cells.push(cell)
      }
      return safe(value)
    }))]).options(fields.map(c=>c.format ?? "text"))
  if(defs.some(d=>Object.values(d).some(x=>x!==undefined))) table.columnDefs(defs)
  if(totalRows!==undefined) table.node.totalRows=totalRows
  if(options.rowActions) table.rowActions(rows.map((row,i)=>options.rowActions(row,i)))
  for(const prop of ["key","bind","selection","filter","sort","limit","page","widths","visible","expanded","breakpoint"])
    if(options[prop]!==undefined) table[prop](options[prop])
  if(options.actions || options.bulkActions) table.onChange({script:"mount"})
  const actions = []
  function append(specs,record) {
    for(const spec of specs ?? []) {
      const btn = ui.button(spec.label).onClick(()=>spec.run(record))
      for(const key of ["key","icon","variant","confirm"]) if(spec[key]) btn[key](spec[key])
      actions.push(btn)
    }
  }
  const row = rows[state[options.bind]-1]
  if(row) append(options.actions,row)
  if(options.selection && state[options.selection]) {
    const selected = state[options.selection].split(",").map(id=>rows[Number(id)-1]).filter(Boolean)
    if(selected.length) append(options.bulkActions,selected)
  }
  return actions.length ? ui.column(table,ui.buttonGroup(actions)) : table
}
