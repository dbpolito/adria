// Compiled into the Blood worker. Handler closures never leave the VM.
function renderPage(Page, context) {
  const {state,event,widget,update,batch,literal} = context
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
  const handlers = {}
  let pending = []
  let page = {}
  const writes = []
  const share = (target,fields) => writes.push(update(fields,target))
  const ui = {}
  const reactiveChange = ADRIA_REACTIVE_CHANGE
  const reactiveSubmit = ADRIA_REACTIVE_SUBMIT
  const modifiers = ADRIA_MODIFIERS
  const containers = ADRIA_CONTAINERS
  const display = (value,format) => format==="currency" ? "$"+Number(value).toFixed(2) : String(value)
  function serializeComponent(){return this.node}
  const isComponent = value => value?.toJSON===serializeComponent
  // Build each prototype once, only for kinds used by this page. Values
  // live on the native node, so setters can be called in any order or repeated.
  const prototypeFor = (kind,fields) => {
    const proto = kind==="page" ? {} : {toJSON:serializeComponent}
    for(const field of fields) {
      proto[field] = function(value) {
        this.node[field] = value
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
  for (const kind of ADRIA_COMPONENTS) {
    let proto
    const create = value => {
      proto ??= prototypeFor(kind,modifiers[kind])
      const builder = Object.create(proto)
      builder.node = {[kind]:proto.format ? String(value) : value}
      if(proto.format) builder.value = value
      if(proto.onClick || proto.onChange || proto.onSubmit || proto.onHover) pending.push(builder)
      return builder
    }
    if(containers.includes(kind)) {
      ui[kind] = (...children) => {
        const nodes = children.length===1 && Array.isArray(children[0]) ? children[0] : children
        for(const child of nodes) if(!isComponent(child)) invalidProps(kind)
        return create(nodes)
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
    for(const builder of pending) {
      const options = builder.node
      if(builder.reactive && builder.refresh!==false) {
        if(builder.mountChange && !options.onChange) options.onChange = {script:"mount"}
        if(builder.mountSubmit && !options.onSubmit) options.onSubmit = {script:"mount"}
      }
      for(const hook of ["onClick","onChange","onSubmit","onHover"]) {
        if(typeof options[hook]!=="function") continue
        const key = options.key ??= "auto-" + serial++
        const name = hook+":"+key
        if(handlers[name]) throw Error("Duplicate handler "+name)
        handlers[name] = options[hook]
        options[hook] = {script:name}
      }
    }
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
  ui.resourceList = (filters,grid,...footer) => ui.column(ui.row(filters),grid,...footer)
  ui.resourceDetail = (title,properties,related) => ui.column(ui.text(title).size("title"),ui.keyValue(properties),related)
  ui.settings = groups => ui.column(groups.map(([label,...fields])=>ui.section(fields).label(label).gap(16))).gap(24)
  ui.masterDetail = (list,body,bind) => ui.split(list,body).bind(bind)
  ui.editor = (actions,document,inspector,bind) => ui.column(ui.row(actions),ui.split(document,inspector).bind(bind))
  ui.workspace = (bind,pages) => ui.sidebar(Object.values(pages)).bind(bind).options(Object.keys(pages)).color("accent")
  const render = () => {
    pending = []
    page = {}
    const initialState = JSON.parse(baseline)
    let tree = Page({ui,state,initialState,widget,share,literal})
    if(tree?.detail===pageProto.detail) {
      page = tree.node
      for(const view of ["preview","compact"]) {
        if(page[view]!==undefined && !isComponent(page[view])) throw Error("Use a UI component for ."+view+"()")
      }
      tree = page.detail
    }
    if(!isComponent(tree)) throw Error("Return a UI component from the page, such as ui.text(value)")
    register()
    return tree
  }
  let detail = render()
  if(event!=="mount") {
    if(!Object.hasOwn(handlers,event)) throw Error("Unknown component action")
    handlers[event]()
    for(const name of Object.keys(handlers)) delete handlers[name]
    detail = render()
  }
  return batch(update({...page,detail,state}),...writes)
}
