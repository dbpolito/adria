// Compiled into the Blood worker. Handler closures never leave the VM.
function renderPage(Page, context) {
  const {state,event,widget,update,batch,literal,search,fixtures} = context
  let {tools,query}=context
  if(fixtures){
    tools=Object.create(null)
    for(const path of fixtures.tools??[]){
      const names=path.split(".")
      if(names.length!==2 || !names.every(Boolean)) throw Error("Use namespace.tool for fixture names")
      tools[names[0]]??=Object.create(null)
      tools[names[0]][names[1]]=()=>{throw Error("Offline fixtures cannot call tools")}
    }
    const refreshed=new Set()
    query=key=>{
      const item=Object.hasOwn(fixtures.queries,key)?fixtures.queries[key]:undefined
      return {loading:!item || refreshed.has(key),data:item?.data,error:item?.error,stale:false,receivedAt:undefined,refresh:()=>refreshed.add(key)}
    }
  }
  // Capture before handlers run, even when the request omits an equal baseline.
  const baseline = JSON.stringify(context.initialState ?? state)
  function hydrate(initial,saved) {
    if(saved===undefined) return initial
    if(initial===null) return saved
    if(saved===null || typeof saved!==typeof initial || Array.isArray(saved)!==Array.isArray(initial)) return initial
    if(typeof initial!=="object" || Array.isArray(initial)) return saved
    for(const key of Object.keys(initial)) {
      if(key==="__proto__" || key==="constructor" || key==="prototype") continue
      saved[key] = hydrate(initial[key],Object.hasOwn(saved,key) ? saved[key] : undefined)
    }
    return saved
  }
  if(event==="mount" && context.initialState!=null) hydrate(JSON.parse(baseline),state)
  let handlers = {}
  let pending = []
  let scrolls = []
  let page = {}
  const writes = []
  let handling=false,notification
  const share = (target,fields) => {
    if(!handling) throw Error("Share changes in an event handler")
    return writes.push(update(fields,target))
  }
  const notify=(message,body)=>{
    if(handling) notification=notificationText(message,body)
    else if(context.loaderNotice) context.loaderNotice(notificationText(message,body))
    else throw Error("Use notify inside an action or query loader")
  }
  const ui = {}
  const reactiveChange = ADRIA_REACTIVE_CHANGE
  const reactiveSubmit = ADRIA_REACTIVE_SUBMIT
  const modifiers = ADRIA_MODIFIERS
  const containers = ADRIA_CONTAINERS
  const display = (value,format) => format==="currency" ? "$"+Number(value).toFixed(2) : String(value)
  function serializeComponent(){return this.node}
  const isComponent = value => value?.toJSON===serializeComponent
  const hooks = ["onClick","onCardClick","onCardMove","onChange","onSubmit","onHover","onMove","onColumnMove","onItemClick"]
  // Build each prototype once, only for kinds used by this page. Values
  // live on the native node, so setters can be called in any order or repeated.
  const prototypeFor = (kind,fields) => {
    const proto = kind==="page" ? {} : {toJSON:serializeComponent}
    for(const field of fields) {
      proto[field] = function(value) {
        if(field==="required" && (kind==="input" || kind==="number") ||
            ["submit","validate","precision","email","maxLength"].includes(field)) {
          this.rules ??= {}
          this.rules[field] = value ?? true
        } else if(field==="columnDefs") {
          if(!Array.isArray(value) || value.length!==this.node.table[0].length)
            throw Error("Expected one definition per table column")
          for(const {width,align,sortable,searchable,cells} of value) {
            if(width!==undefined && (!Number.isInteger(width) || width<40 || width>300) ||
              align!==undefined && !["start","center","end"].includes(align) ||
              [sortable,searchable].some(x=>x!==undefined && typeof x!=="boolean") ||
              cells!==undefined && (!Array.isArray(cells) || cells.length!==this.node.table.length-1 || !cells.every(isComponent)))
              throw Error("Invalid table column")
          }
          this.node.columnDefs=value
        } else if(field==="rowActions") {
          if(!Array.isArray(value) || value.length!==this.node.table.length-1 ||
            !value.every(item=>isComponent(item) && ["button","iconButton","buttonGroup","dropdown"].some(k=>Object.hasOwn(item.node,k))))
            throw Error("rowActions needs one button, icon button, button group or dropdown per record")
          this.node.rowActions=value
        } else if(field==="tracks") {
          if(!Array.isArray(value) || value.length!==this.node.row.length ||
            value.some(size=>typeof size==="string"?!/^([1-9]\d?|100)fr$/.test(size):!Number.isFinite(size)||size<40||size>1800))
            throw Error('Use one row track per child: 40–1800 points or "1fr"–"100fr"')
          this.node.tracks=value
        } else if(field==="confirmDiscard") this.node[field]=value ?? "Discard changes?"
        else if(field==="fillHeight") this.node[field]=value ?? 180
        else if(["clearable","copyable","readOnly","horizontal","wrap","selected"].includes(field)) this.node[field]=value ?? true
        else this.node[field] = value
        return this
      }
    }
    if(proto.format) proto.format = function(format) {
      this.node[kind] = display(this.value,format)
      return this
    }
    if(proto.primary) {
      for(const role of ["primary","secondary"]) {
        proto[role] = function(value) {
          if(!(role==="secondary" && typeof value==="string") && !isComponent(value))
            throw Error("Use ui.button() for ."+role+"()")
          this.node[role] = value
          return this
        }
      }
    }
    if(proto.reactive) {
      proto.mountChange = reactiveChange.includes(kind)
      proto.mountSubmit = reactiveSubmit.includes(kind)
      proto.reactive = function(refresh) {
        this.refresh = refresh
        return this
      }
    }
    // Recipes lower removable badges to buttons and sortable lists to scrolls.
    // Preserve registration order for auto-generated keys.
    proto.hooks=kind==="scroll" ? hooks :
      hooks.filter(key=>proto[key] || (key==="onClick" && proto.onRemove))
    return proto
  }
  const pageProto = prototypeFor("page",ADRIA_PAGE_MODIFIERS)
  ui.page = (...args) => {
    if(args.length) throw Error("ui.page() takes no arguments; use fluent modifiers")
    const builder = Object.create(pageProto)
    builder.node = {}
    return builder
  }
  const invalidProps = kind => {throw Error("ui."+kind+" does not accept props; use fluent modifiers")}
  // The build embeds the same component list used by OpenCode and the docs.
  let boundList
  for (const kind of Object.keys(modifiers)) {
    let proto
    const create = value => {
      proto ??= prototypeFor(kind,modifiers[kind])
      const builder = Object.create(proto)
      builder.node = {[kind]:proto.format ? String(value) : value}
      if(proto.format) builder.value = value
      if(proto.onClick || proto.onChange || proto.onSubmit || proto.onHover) pending.push(builder)
      if(kind==="scroll") scrolls.push(builder)
      return builder
    }
    if(kind==="kanban") {
      // The sortable recipe keeps the compact binding format for saved boards.
      boundList=create
    } else if(containers.includes(kind)) {
      ui[kind] = (...children) => {
        const nodes = children.length===1 && Array.isArray(children[0]) ? children[0] : children
        const visible=nodes.filter(child=>child!==null && child!==false)
        for(const child of visible) {
          if(child===undefined) throw Error("Undefined child in ui."+kind+". Return a component or null.")
          if(!isComponent(child)) invalidProps(kind)
        }
        return create(visible)
      }
    } else {
      ui[kind] = (value,...extra) => {
        if(extra.length) invalidProps(kind)
        return create(value)
      }
    }
  }
  // Resolve final keys and handlers in construction order, including
  // preview and compact nodes, without walking unrelated data in the tree.
  const register = () => {
    let serial = 0
    for(const builder of scrolls) {
      const node=builder.node
      if(builder.list && node.horizontal) {
        const {items,render,onMove}=builder.list
        node.scroll=items.map((item,index)=>render(item,index))
        if(!onMove || !node.scroll.every(child=>child?.list)) throw Error("Horizontal sorting needs lists and onMove")
        node.onColumnMove=event=>onMove({...event,item:items[event.from]})
        delete builder.list
      }
      if(node.horizontal && node.scroll.some(child=>child.list)) compileLists(node,node.scroll)
    }
    for(const builder of pending) {
      const options = builder.node
      if(builder.parentList) continue
      if(builder.list) compileLists(options,[builder])
      if(Array.isArray(options.kanban)) {
        if(!Array.isArray(options.bind)) throw Error("Use ui.kanban(tasks).bind(columns) with two arrays")
        options.kanban={tasks:options.kanban,columns:options.bind}
        delete options.bind
        options.key ??= "board-"+serial++
      }
      if(options.horizontal || options.lists) options.key ??= "scroll-"+serial++
      if(page.density && builder.size && options.text===undefined && options.code===undefined)
        options.size ??= page.density
      if(options.onRemove) {
        options.button=options.badge
        options.onClick=options.onRemove
        options.variant="filled"
        options.size ??= "small"
        options.trailingIcon="xmark"
        delete options.onRemove
        delete options.badge
      }
      if(builder.rules?.precision!==undefined) {
        if(typeof state[options.number]!=="string") throw Error("Use a string binding for decimal input")
        options.input=options.number
        delete options.number
        delete options.min
        delete options.max
      }
      if(builder.reactive && builder.refresh!==false) {
        if(builder.mountChange && !options.onChange) options.onChange = {script:"mount"}
        if(builder.mountSubmit && !options.onSubmit) options.onSubmit = {script:"mount"}
      }
      const afterMove=options.onChange
      if(options.onCardMove!==undefined && (typeof options.onCardMove!=="function" ||
        (afterMove && typeof afterMove!=="function" && afterMove.script!=="mount")))
        throw Error("Use callbacks for onCardMove and onChange")
      for(const hook of builder.hooks) {
        if(typeof options[hook]!=="function") continue
        const key = options.key ??= "auto-" + serial++
        // Keep raw keys for identity and inspection. Only the callback wire
        // format needs escaping: colons separate the drag and click indices.
        const name = hook+":"+encodeURIComponent(key)
        if(handlers[name]) throw Error("Duplicate handler "+name)
        const handler=options[hook]
        handlers[name] = hook==="onColumnMove" ? (from,to)=>{
          const columns=options.lists ?? options.kanban?.columns ?? state[options.bind]
          if(!columns[from] || !columns[to] || from===to) throw Error("Invalid column move")
          return handler({id:columns[from].id,from,to})
        } : hook==="onCardMove" ? cardMove(options,handler,afterMove) : hook==="onCardClick" ? index=>{
          const tasks=options.kanban?.tasks ?? state[options.kanban]
          if(!Array.isArray(tasks) || !Number.isInteger(index) || index<0 || index>=tasks.length)
            throw Error("Unknown Kanban card")
          return handler(tasks[index],index)
        } : handler
        options[hook] = {script:name}
      }
    }
    delete page.density
  }
  ui.accordionGroup = (...items) => {
    if(items.length===1 && Array.isArray(items[0])) items = items[0]
    const rows = []
    for(const item of items) {
      if(!isComponent(item) || !item.node.accordion) throw Error("Use ui.accordion() inside ui.accordionGroup()")
      if(rows.length) rows.push(ui.divider(true))
      rows.push(item)
    }
    return ui.column(rows).gap(0)
  }
  ui.emptyState = (title,description,...actions) => {
    const content = [ui.text(title).size("title").align("center")]
    if(description) content.push(ui.text(description).color("muted").align("center"))
    if(actions.length) content.push(ui.buttonGroup(...actions).align("center"))
    return ui.card(content).pad(24).gap(10)
  }
  ui.dashboard = (metrics,...sections) => ui.column(ui.row(metrics),...sections).gap(20)
  ui.responsive = (minimum,...children) => ui.row(...children).minWidth(minimum)
  ui.resourceList = (filters,grid,...footer) => ui.column(ui.row(filters),grid,...footer)
  ui.resourceDetail = (title,properties,related) => ui.column(ui.text(title).size("title"),ui.keyValue(properties),related)
  ui.settings = groups => ui.column(groups.map(([label,...fields])=>ui.section(fields).label(label).gap(16))).gap(24)
  ui.masterDetail = (list,body,bind) => ui.split(list,body).bind(bind)
  ui.editor = (actions,document,inspector,bind) => ui.column(ui.row(actions),ui.split(document,inspector).bind(bind))
  ui.workspace = (bind,pages) => ui.sidebar(Object.values(pages)).bind(bind).options(Object.keys(pages)).color("accent")
  ADRIA_DATABASE
  ADRIA_RECIPES
  const render = () => {
    context.beforeRender?.()
    formIndex = 0
    pending = []
    scrolls = []
    page = {}
    const initialState = JSON.parse(baseline)
    let tree = Page({ui,state,initialState,widget,share,literal,db,tools,query,search,notify})
    if(tree?.detail===pageProto.detail) {
      page = tree.node
      if(page.density && !["sm","md","lg"].includes(page.density)) throw Error("Choose sm, md or lg density")
      for(const view of ["preview","compact"]) {
        if(page[view]!==undefined && !isComponent(page[view])) throw Error("Use a UI component for ."+view+"()")
      }
      tree = page.detail
    }
    if(!isComponent(tree)) throw Error("Return a UI component from the page, such as ui.text(value)")
    register()
    return tree
  }
  const finish = detail => batch(update({...page,detail,state}),...writes)
  const cardEvent=event.startsWith("onCardClick:")
  const pair=/^(onColumnMove|onItemClick):/.test(event)
  const moveEvent=pair || event.startsWith("onMove:") || event.startsWith("onCardMove:")
  const rerender = value => {
    handling=false
    const panel=(cardEvent || /^(onClick|onItemClick):/.test(event)) && isComponent(value) && (value.node.dialog || value.node.drawer) ? value : undefined
    handlers = {}
    const result=finish(render())
    if(panel) result.cardDialog=panel
    if(notification!==undefined) result.notification=notification
    return result
  }
  const detail = render()
  if(event!=="mount") {
    const parts=cardEvent || moveEvent ? event.split(":") : []
    const action=parts.length ? parts.slice(0,2).join(":") : event
    if(cardEvent && (parts.length!==3 || !/^\d+$/.test(parts[2]))) throw Error("Missing Kanban card index")
    if(moveEvent && (parts.length!==(pair?4:6) || parts.slice(2).some(x=>!/^\d+$/.test(x)))) throw Error("Invalid move indices")
    if(!Object.hasOwn(handlers,action)) throw Error("Unknown component action")
    context.beforeAction?.()
    handling=true
    const result=parts.length ? handlers[action](...parts.slice(2).map(Number)) : handlers[action]()
    if(result?.then) {
      if(!tools) throw Error("Async actions require a tools connection")
      return result.then(rerender)
    }
    return rerender(result)
  }
  return finish(detail)
}
