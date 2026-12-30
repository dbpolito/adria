import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import test from "node:test"
import {modifierHelp} from "./modifier-help.js"
import {change, components, containers, embedSdk, entries, feedback, modifiers, pageModifiers, submit} from "./primitives.js"

const sdk = embedSdk(readFileSync(new URL("./sdk.js", import.meta.url), "utf8"))
const renderPage = Function(`${sdk}\nreturn renderPage`)()
// Match the worker boundary: only the serialized page leaves PsychoScript.
const run = (Page,event="mount",state={}) => JSON.parse(JSON.stringify(renderPage(Page,{
  state, event, update:page=>page, batch:page=>page
})))
const render = children => run(({ui}) => ui.column(children({ui}))).detail.column

test("row tracks correspond to actual children and reject invalid weights",()=>{
  const row=({ui})=>ui.row(ui.text("A"),false,null,ui.text("B"))
  assert.deepEqual(run(ctx=>row(ctx).tracks([180,"2fr"])).detail.tracks,[180,"2fr"])
  for(const tracks of [[],[100],["0fr",120],["1.5fr",42],["101fr",50],[39,100],[{},null]])
    assert.throws(()=>run(ctx=>row(ctx).tracks(tracks)),/track/)
})

test("CSV exchanges preserve opaque text, embedded quotes and line endings",()=>{
  run(({ui})=>{
    const rows=[["ID","Notes"],["001","a,\r\n\"β\""],["",""]]
    assert.deepEqual(ui.fromCSV(ui.toCSV(rows)+"\r\n"),rows)
    assert.deepEqual(ui.fromCSV("a,b\nx,"),[["a","b"],["x",""]])
    for(const input of ['"oops','"a"b','a,b\nc','a"b',"x".repeat(32769)]) assert.throws(()=>ui.fromCSV(input))
    assert.throws(()=>ui.toCSV([[{}]]))
    return ui.text("OK")
  })
})

test("money rounds decimal products and tax once, rejecting malformed and unsafe totals",()=>{
  run(({ui})=>{
    assert.equal(ui.toCents("19.98","1.5"),2997)
    assert.equal(ui.toCents(".01",".5"),1)
    assert.equal(ui.toCents("0"),0)
    assert.equal(ui.percentCents(200,"8.25"),17)
    assert.equal(ui.percentCents(2997,"8.25"),247)
    assert.equal(ui.percentCents(-1,"5"),null)
    assert.equal(ui.toCents("90071992547409.91"),Number.MAX_SAFE_INTEGER)
    assert.equal(ui.toCents("90071992547409.92"),null)
    for(const input of ["","-1","2oops","1.234","3e4",null]) assert.equal(ui.toCents(input),null)
    assert.equal(ui.formatCents(-5,"€"),"-€0.05")
    assert.throws(()=>ui.formatCents(null),/integer cents/)
    return ui.text("ok")
  })
})

test("query views retry failed reads and retain cached data on refresh",()=>{
  const view=result=>({ui})=>ui.queryView(result,data=>ui.text(data[0]),"Nothing here")
  assert.equal(run(view(null)).detail.callout,"Connection unavailable")
  assert.equal(run(view({loading:true})).detail.skeleton,true)
  assert.equal(run(view({loading:true,data:["Cached"]})).detail.text,"Cached")
  const stale=run(view({error:"Offline",data:["Previous"],stale:true})).detail.column
  assert.equal(stale[0].tone,"warning")
  assert.match(stale[0].callout,/Showing cached data.*Offline/)
  assert.equal(stale[1].button,"Retry")
  assert.equal(stale[2].text,"Previous")
  assert.match(JSON.stringify(run(view({data:[]})).detail),/Nothing here/)
  let retries=0
  const page=view({error:"Offline",refresh:()=>{retries++}})
  const retry=run(page).detail.column[1]
  assert.equal(retries,0)
  run(page,retry.onClick.script)
  assert.equal(retries,1)
})

test("nested route references, strings and breadcrumbs share one path",()=>{
  const Page=({ui,state})=>{
    const home=({go,route})=>ui.button("Open").key("open").onClick(()=>go(route.home.team.edit))
    const edit=({go})=>ui.button("Switch").key("switch").onClick(()=>go("home.user.edit"))
    const list=()=>{throw Error("inactive page rendered")}
    return ui.routes("view",ui.route("home",home).child(
      ui.route("team",list).title(state.team).onLeave(()=>state.log+="T")
        .child(ui.route("edit",edit).onLeave(()=>state.log+="E")),
      ui.route("user",list).child(ui.route("edit",edit))
    ))
  }
  const state={view:"home",team:"Support",log:""}
  const opened=run(Page,"onClick:open",state)
  assert.equal(opened.state.view,"home.team.edit")
  assert.deepEqual(opened.detail.trail,["Support","Edit"])
  const switched=run(Page,"onClick:switch",{...opened.state})
  assert.deepEqual(switched.detail.trail,["User","Edit"])
  assert.equal(switched.state.log,"ET")
  const back=run(Page,"back:0",{...opened.state})
  assert.equal(back.state.view,"home")
  assert.equal(back.state.log,"ET")
  assert.throws(()=>run(Page,"mount",{view:"edit"}),/ambiguous/)
})

test("routes accept saved flat paths and reject duplicate siblings and cycles",()=>{
  const child=({ui,back})=>ui.button("Back").key("back").onClick(back)
  const root=({ui})=>ui.text("Home")
  const Page=({ui})=>ui.routes("route",ui.route("home",root).child(ui.route("edit",child)))
  assert.equal(run(Page,"onClick:back",{route:"edit"}).state.route,"home")
  const old=({ui})=>ui.routes("route",{home:{render:root},edit:{parent:"home",title:"Edit",render:child}})
  assert.equal(run(old,"onClick:back",{route:"edit"}).state.route,"home")
  assert.throws(()=>run(({ui})=>{
    const item=ui.route("item",child)
    return ui.routes("route",ui.route("home",root).child(item,item))
  },"mount",{route:"home"}),/Duplicate route/)
  assert.throws(()=>run(({ui})=>{
    const item=ui.route("item",child)
    return ui.routes("route",item.child(item))
  },"mount",{route:"item"}),/eight child levels/)
})

test("catalog covers native kinds and the worker SDK fits the source budget", () => {
  const context = readFileSync(new URL("./context.js", import.meta.url), "utf8")
  assert.ok(Buffer.byteLength(context+sdk)<=49152)
  assert.deepEqual(Object.keys(modifiers),components)
  const board = readFileSync(new URL("../scene/board.blood", import.meta.url), "utf8")
  const kinds = board.match(/fn container_kind\([^}]+?one_of\(kind, (\[[^\]]+\])/)[1]
  assert.deepEqual(containers,JSON.parse(kinds))
  for(const [kind,fields] of Object.entries(modifiers)) {
    assert.equal(new Set(fields).size,fields.length,kind)
    for(const field of fields) assert.ok(modifierHelp(kind,field)?.[1],kind+'.'+field)
    assert.ok(!fields.includes(kind))
    for(const [name,kinds] of Object.entries({
      onChange:change, onSubmit:submit, description:feedback, error:feedback, prefix:entries, suffix:entries
    })) assert.equal(fields.includes(name),kinds.includes(kind),kind+"."+name)
    assert.equal(fields.includes("onClick"),["button","iconButton","column","row","card","section"].includes(kind),kind)
  }
})

test("conditional children skip only null and false without filtering data arrays",()=>{
  const nodes=render(({ui})=>[null,ui.row([false,ui.text("Title")]),false,ui.table([[null,false]])])
  assert.deepEqual(nodes,[{row:[{text:"Title"}]},{table:[[null,false]]}])
  assert.throws(()=>render(()=>[undefined]),/Undefined child in ui.column/)
  assert.throws(()=>render(()=>[0]),/fluent modifiers/)
})

test("resource edits preserve opaque ids and custom fields; cancel and invalid saves leave records intact",()=>{
  const Page=({ui})=>ui.resource("rows",{name:"draft"},{newId:()=>"new / 2"})
  const state={rows:[{id:"α: 1",name:"A",other:9}],draft:"",mode:"",selected:""}
  const buttons=object=>!object || typeof object!=="object"?[]:object.button?[object]:Object.values(object).flatMap(buttons)
  const click=name=>{
    const control=buttons(run(Page,"mount",state).detail).find(b=>b.button===name)
    if(name==="Delete") assert.ok(control.confirm)
    return run(Page,control.onClick.script,state)
  }
  click("Edit")
  assert.equal(state.draft,"A")
  state.draft="B"
  click("Cancel")
  assert.equal(state.rows[0].name,"A")
  click("Edit")
  state.draft="B"
  click("Save")
  assert.deepEqual(state.rows,[{id:"α: 1",name:"B",other:9}])
  click("Add")
  assert.match(JSON.stringify(click("Save").detail),/required/)
  state.draft="C"
  click("Save")
  click("Delete")
  assert.deepEqual(state.rows,[{id:"new / 2",name:"C"}])
})

test("filter chips reset pagination and bulk actions use original order",()=>{
  const state={rows:[{id:1},{id:2}],term:"Ada",status:1,page:3,picked:"2,1",sent:""}
  const Page=({ui})=>ui.column(ui.filters("term",[["status","Status",["All","Active"]]],"page"),
    ui.bulkActions(state.rows,"picked",[{label:"Send",confirm:"Send?",run:rows=>state.sent=rows.map(r=>r.id).join()}]))
  const [filters,group]=run(Page,"mount",state).detail.column
  run(Page,filters.column[1].row[1].onClick.script,state)
  assert.equal(state.page,0)
  assert.equal(state.status,0)
  assert.equal(group.buttonGroup[0].confirm,"Send?")
  run(Page,run(Page,"mount",state).detail.column[1].buttonGroup[0].onClick.script,state)
  assert.equal(state.sent,"2,1")
})

test("every kind chains, preserves payload shape and rejects legacy props", () => {
  const data = [[1,2],[3,4]]
  const nodes = render(({ui})=>components.map(kind=>{
    const container = containers.includes(kind)
    const value = container ? [ui.text("a"),ui.text("b")] : ["text","kpi","kanban"].includes(kind) ? "abc" : data
    assert.throws(()=>ui[kind](value,{}),/fluent modifiers/)
    const node = ui[kind](value)
    for(const field of modifiers[kind]) assert.equal(typeof node[field],"function",kind+"."+field)
    if(container) {
      assert.throws(()=>ui[kind](ui.text("a"),{gap:2}),/fluent modifiers/)
      assert.deepEqual(JSON.stringify(ui[kind](...value)),JSON.stringify(node))
    }
    return node.key("old").key(kind).show("flag").equals(2)
  }))
  for(const [i,kind] of components.entries()) {
    assert.deepEqual(nodes[i][kind],containers.includes(kind) ? [{text:"a"},{text:"b"}] :
      ["text","kpi","kanban"].includes(kind) ? "abc" : data,kind)
    assert.equal(nodes[i].key,kind)
    assert.equal(nodes[i].show,"flag")
    assert.equal(nodes[i].equals,2)
  }
})

test("form validation gates clicks and Return and skips hidden fields",()=>{
  const Page=({ui,state})=>ui.form(
    ui.input("name").required("Name please").show("show"),
    ui.input("email").required().email().maxLength(30).key("mail"),
    ui.decimal("amount").required().min(-500).max(1000),
    ui.button("Save").key("save").submit()
  ).onSubmit(()=>state.saved=1)
  const state={email:"bad",show:0,name:"",amount:"-30.123"}
  const invalid=run(Page,"onClick:save",state).detail.column
  assert.equal(invalid[0].error,undefined)
  assert.match(invalid[1].error,/email/)
  assert.match(invalid[2].error,/decimal/)
  assert.equal(invalid[2].input,"amount")
  assert.equal(state.saved,undefined)
  state.email="hello@example.com"
  state.amount="-123.45"
  run(Page,"onSubmit:mail",state)
  assert.equal(state.saved,1)
})

test("records use stable IDs, enforce unique keys and support related rows",()=>{
  const state={rows:[{id:"a",team:3}]}
  run(({ui})=>{
    const records=ui.records("rows")
    records.add({id:"b",team:3})
    assert.equal(records.where("team",3).length,2)
    records.edit("a",{team:2})
    assert.equal(records.get("a").team,2)
    assert.throws(()=>records.add({id:"b"}),/duplicate/)
    assert.throws(()=>records.edit("b",{id:"x"}),/Reserved/)
    records.remove("a")
    assert.equal(records.get("a"),undefined)
    assert.throws(()=>records.remove("absent"),/Unknown/)
    assert.throws(()=>ui.component(()=>null)(),/UI node/)
    assert.ok(ui.resourceTable([],[],{loading:true}).node.skeleton)
    return ui.resourceTable([],[],{error:"Unavailable"})
  },"mount",state)
  assert.deepEqual(state.rows,[{id:"b",team:3}])
})

test("column renderers keep source values separate from cell components",()=>{
  const rows=[{id:"a",total:12},{id:"b",total:3}]
  const {detail}=run(({ui})=>ui.resourceTable(rows,[
    ui.tableColumn("id").label("ID").width(150).sortable(false).badge("success"),
    {field:"total",format:"number",searchable:false,render:(value,row,i)=>ui.text(`${i}:${row.id} $${value}`)}
  ]))
  assert.deepEqual(detail.table,[["ID","total"],["a","12"],["b","3"]])
  assert.deepEqual(detail.columnDefs[0],{width:150,sortable:false,cells:rows.map(r=>({badge:r.id,color:"success"}))})
  assert.equal(detail.columnDefs[1].cells[1].text,"1:b $3")
  for(const invalid of [{align:"middle"},{width:0},{sortable:"yes"},{render:()=>1}]){
    assert.throws(()=>run(({ui})=>ui.resourceTable(rows,[{field:"id",...invalid}])),/Invalid table column|UI node/)
  }
  assert.throws(()=>run(({ui})=>ui.table([["X"],["Y"]]).columnDefs([{cells:[]}])),/Invalid table column/)
})

test("row actions require one control per source row and capture original records",()=>{
  const state={rows:[{id:"a"},{id:"b"}]}
  const Page=({ui})=>ui.resourceTable(state.rows,[{field:"id"}],{
    rowActions:row=>ui.dropdown(ui.button("Pick").onClick(()=>state.picked=row.id)).label("More")
  })
  const {detail}=run(Page,"mount",state)
  run(Page,detail.rowActions[1].dropdown[0].onClick.script,state)
  assert.equal(state.picked,"b")
  for(const controls of [ui=>[],ui=>[ui.text("no")]]) {
    assert.throws(()=>run(({ui})=>ui.table([["Name"],["A"]]).rowActions(controls(ui))),/one button/)
  }
})

test("resource callbacks receive original records for single and bulk selection",()=>{
  const Page=({ui,state})=>ui.resourceTable(state.rows,[{field:"name"}],{
    bind:"row",selection:"ids",
    actions:[{label:"Edit",key:"edit",run:r=>state.picked=r.name}],
    bulkActions:[{label:"All",key:"all",run:rows=>state.picked=rows.map(r=>r.name).join("")}]
  })
  const state={rows:[{name:"A"},{name:"B"}],row:2,ids:"2,1"}
  assert.equal(run(Page,"mount",state).detail.column[0].onChange.script,"mount")
  run(Page,"onClick:edit",state)
  assert.equal(state.picked,"B")
  run(Page,"onClick:all",state)
  assert.equal(state.picked,"BA")
})

test("density respects explicit sizes and removable badges use native actions",()=>{
  const Page=({ui,state})=>ui.page().density("lg").detail(ui.column(
    ui.text("Tags"),ui.input("q"),ui.button("Find").size("sm").onClick(()=>{}),
    ui.badge("Sales").key("sales").onRemove(()=>state.removed=1)
  ))
  const {detail:{column},density}=run(Page)
  assert.equal(density,undefined)
  assert.deepEqual(column.map(c=>c.size),[undefined,"lg","sm","lg"])
  assert.equal(column[3].trailingIcon,"xmark")
  assert.equal(run(Page,column[3].onClick.script).state.removed,1)
})

test("wizard validation, repeaters, presets and worker-side search compose with existing handlers",()=>{
  const state={step:0,name:"",rows:["A","B"],date:"",query:"Be",picked:0}
  const Page=({ui,state})=>ui.column(
    ui.wizard("step",[["Name",ui.input("name").required()],["Review",ui.text("Review")]],()=>{}),
    ui.repeater(state.rows,item=>ui.text(item),()=>state.rows.push("C")),
    ui.datePresets("date",[["Launch","2026-12-01"]]),
    ui.searchSelect("query","picked",query=>[[5,"Alpha"],[7,"Beta"]].filter(pair=>pair[1].startsWith(query)))
  )
  const click=button=>run(Page,button.onClick.script,state).detail.column
  const [wizard,repeater,dates,search]=run(Page,"mount",state).detail.column
  const next=wizard.column[2].column[1].buttonGroup[0]
  click(next)
  assert.equal(state.step,0)
  click(search.column[1])
  assert.equal(state.picked,7)
  click(dates.buttonGroup[0])
  assert.equal(state.date,"2026-12-01")
  click(repeater.column[1].card[1].buttonGroup[0])
  assert.deepEqual(state.rows,["B","A"])
  state.name="Ada"
  click(next)
  assert.equal(state.step,1)
})

test("emptyState composes existing controls and retains callback keys",()=>{
  const Page=({ui,state})=>state.added ? ui.text("Created") :
    ui.emptyState("No projects","Create one.",ui.button("Create").key("create").onClick(()=>state.added=1))
  const empty=run(Page).detail
  assert.equal(empty.card[2].buttonGroup[0].onClick.script,"onClick:create")
  assert.equal(run(Page,"onClick:create").detail.text,"Created")
})

test("virtual templates render once per populated lane and retain original records",()=>{
  let renders=0
  const Page=({ui,state})=>ui.sortable(state.lanes,lane=>
    ui.sortable(lane.rows,row=>{renders++;return ui.card(ui.text(row.title))})
      .virtual(["title"]).onItemClick((item,index)=>state.selected=[item.id,index])
      .id(lane.id).dragHandle().header(ui.text(lane.id))
  ).horizontal().onMove(({from,to})=>ui.moveItem(state.lanes,from,state.lanes,to)).key("board")
  const rows=Array.from({length:1000},(_,i)=>({title:"Job "+i,id:"external:"+i}))
  const state={lanes:[{id:"team α",rows},{id:"Empty",rows:[]}]}
  const {detail}=run(Page,"mount",state)
  assert.equal(renders,1)
  assert.equal(detail.lists[0].template.card[0].text,"@row:0")
  assert.deepEqual(detail.lists[0].items[999],["Job 999"])
  run(Page,"onItemClick:board:0:999",state)
  assert.deepEqual(state.selected,["external:999",999])
  run(Page,"onColumnMove:board:0:1",state)
  assert.equal(state.lanes[1].rows,rows)
  assert.throws(()=>run(Page,"onColumnMove:board:0:2",state),/Invalid column/)
  assert.throws(()=>run(Page,"onItemClick:board:0:0",state),/Invalid list/)
})

test("sortable lists resolve records and zones in the worker, including empty destinations",()=>{
  const Page=({ui,state})=>ui.scroll(
    ui.sortable(state.items,item=>ui.card(ui.text(item.name)).key("item").onClick(()=>state.open=item.id))
      .id("Incoming / A").group("g").header(ui.text("Inbox")).onMove(move=>state.move=move),
    ui.dropZone("Review").group("g").onDrop(move=>state.received=move),
    ui.dropZone("Other",ui.draggable(42,ui.text("Test"))).group("other")
  ).horizontal().key("flow")
  const state={items:[{id:"α:1",name:"Issue"}]}
  const view=run(Page,"mount",state).detail
  assert.equal(view.onMove.script,"onMove:flow")
  assert.equal(view.lists[0].items[0].onClick.script,"onClick:item")
  run(Page,"onClick:item",state)
  assert.equal(state.open,"α:1")
  run(Page,"onMove:flow:0:0:1:0",state)
  assert.deepEqual(state.received,{item:state.items[0],source:"Incoming / A",from:0,target:"Review",to:0})
  assert.throws(()=>run(Page,"onMove:flow:0:0:2:0",state),/Invalid list move/)
  assert.throws(()=>run(Page,"onMove:flow:0:2:1:0",state),/Invalid list move/)
})

test("Kanban moves stage the complete task and run onChange once after onCardMove",()=>{
  const Page=({ui,state})=>ui.kanban("tasks").bind("columns").key("board")
    .onCardMove(move=>state.events.push(move)).onChange(()=>state.events.push("changed"))
  const state={columns:[{id:"Open"},{id:"Team B: review"}],events:[],
    tasks:[{id:"t1",column:"Open"},{id:"t2",column:"Team B: review"},
      {id:"issue:α",column:"Open",owner:"Sam"}]}
  run(Page,"onCardMove:board:0:1:1:0",state)
  assert.deepEqual(state.events,[{task:{id:"issue:α",column:"Team B: review",owner:"Sam"},
    fromColumn:"Open",toColumn:"Team B: review",fromIndex:1,toIndex:0},"changed"])
  assert.deepEqual(state.tasks.map(t=>t.id),["t1","issue:α","t2"])
  run(Page,"onCardMove:board:1:0:1:1",state)
  assert.deepEqual(state.tasks.map(t=>t.id),["t1","t2","issue:α"])
  assert.equal(state.events.length,4)
  for(const move of ["1:0:1:0","1:0:1:2","1:9:0:0","1:0:8:0"])
    assert.throws(()=>run(Page,"onCardMove:board:"+move,state),/Invalid Kanban move/)
})

test("Kanban clicks receive the full task and its array index independently of drops",()=>{
  const [compact,recipe]=render(({ui})=>[ui.sortable("tasks").bind("columns"),ui.kanban("tasks").bind("columns")])
  assert.deepEqual(compact,recipe)
  const state={tasks:[{id:'two',owner:'Jo'},{id:'one',owner:'Ana'}]}
  const Page=({ui,state})=>ui.kanban("tasks").bind("columns").key("board")
    .onCardClick((task,index)=>{state.selected=[task.owner,index]})
    .onChange(()=>{state.moved=true})
  assert.equal(run(Page,"mount",state).detail.onCardClick.script,"onCardClick:board")
  run(Page,"onCardClick:board:1",state)
  assert.deepEqual(state.selected,['Ana',1])
  assert.equal(state.moved,undefined)
  run(Page,"onChange:board",state)
  assert.equal(state.moved,true)
  assert.throws(()=>run(Page,"onCardClick:board:2",state),/Unknown Kanban card/)
})

test("onHover accepts popovers and registers callbacks independently of clicks",()=>{
  const Page=({ui,state})=>ui.column(
    ui.badge("Beta").onHover(ui.popover(ui.text("Early access")).height(80)),
    ui.button("Edit").onHover(()=>state.mode="preview").onClick(()=>state.mode="edit").key("edit"),
    ui.text(state.mode)
  )
  const [badge,button]=run(Page,"mount",{mode:"idle"}).detail.column
  assert.deepEqual(badge.onHover,{popover:[{text:"Early access"}],height:80})
  for(const [hook,value] of [["onHover","preview"],["onClick","edit"]]){
    assert.equal(button[hook].script,hook+":edit")
    assert.equal(run(Page,button[hook].script,{mode:"idle"}).detail.column[2].text,value)
  }
})

test("backdrop dismissal is scoped to panels and accordion groups compose ordinary nodes", () => {
  const [dialog,drawer,group] = render(({ui}) => {
    const one = ui.accordion(ui.text("Body")).label("One").bind("first")
    const two = ui.accordion(ui.text("Body")).label("Two").bind("second")
    assert.equal(one.dismissible,undefined)
    assert.throws(()=>ui.accordionGroup(ui.text("Invalid")),/accordion/)
    assert.deepEqual(JSON.stringify(ui.accordionGroup([one,two])),JSON.stringify(ui.accordionGroup(one,two)))
    return [ui.dialog(one).dismissible(false),ui.drawer(two).dismissible(true),ui.accordionGroup(one,two)]
  })
  assert.equal(dialog.dismissible,false)
  assert.equal(drawer.dismissible,true)
  assert.deepEqual(group,{column:[dialog.dialog[0],{divider:true},drawer.drawer[0]],gap:0})
})

test("button variants serialize on shared triggers and grouped actions", () => {
  const [group,popover,toggle] = render(({ui}) => [
    ui.buttonGroup(
      ui.button("Save").variant("outline").variant("primary").color("blue"),
      ui.iconButton("star.fill").variant("ghost"),
      ui.dropdown(ui.button("Retry")).variant("subtle").label("More")
    ),
    ui.popover(ui.text("Details")).variant("outline"),
    ui.toggle("active").variant("ghost")
  ])
  assert.deepEqual(group.buttonGroup,[
    {button:"Save",variant:"primary",color:"blue"},
    {iconButton:"star.fill",variant:"ghost"},
    {dropdown:[{button:"Retry"}],variant:"subtle",label:"More"}
  ])
  assert.equal(popover.variant,"outline")
  assert.equal(toggle.variant,"ghost")
})

test("SDK defaults only install supported events", () => {
  const nodes = render(({ui}) => components.map(key => ui[key](containers.includes(key)?[]:"value")))
  for (const [index,key] of components.entries()) {
    const node = nodes[index]
    assert.equal(node.onChange?.script, change.includes(key) && !["input","number","table"].includes(key) ? "mount" : undefined, key)
    assert.equal(node.onSubmit?.script, key === "number" ? "mount" : undefined, key)
  }
  assert.deepEqual(submit, ["input","number"])
  for (const key of ["input","number","select"]) assert.ok(change.includes(key))
})

test("explicit handlers and reactive opt-out survive SDK generation", () => {
  const [input,number,select,local] = render(({ui}) => [
    ui.input("query").key("q").onChange(()=>{}).onSubmit(()=>{}),
    ui.number("count").reactive(false),
    ui.select("index").key("pick").onChange(()=>{}).reactive(false),
    ui.select("index").reactive(false)
  ])
  assert.equal(input.onChange.script,"onChange:q")
  assert.equal(input.onSubmit.script,"onSubmit:q")
  assert.deepEqual(number,{number:"count"})
  assert.equal(select.onChange.script,"onChange:pick")
  assert.deepEqual(local,{select:"index"})
})

test("variadic containers and fluent modifiers emit native nodes", () => {
  const {detail} = run(({ui}) => ui.column(
    ui.row(
      ui.text(3).color("mint").format("currency").size("title").color("ink").weight("medium"),
      ui.button("Save").required(["name"]).onClick({toast:"Saved"})
    ).gap(4).minWidth(120).align("center"),
    ui.column([ui.input("name").label("Name").hint("Type here")]).gap(8).key("fields")
  ).gap(12))
  assert.deepEqual(detail,{column:[
    {row:[
      {text:"$3.00",color:"ink",size:"title",weight:"medium"},
      {button:"Save",required:["name"],onClick:{toast:"Saved"}}
    ],gap:4,minWidth:120,align:"center"},
    {column:[{input:"name",label:"Name",hint:"Type here"}],gap:8,key:"fields"}
  ],gap:12})
})

test("page and overlay fields do not shadow methods or leak across builders", () => {
  assert.throws(()=>run(({ui})=>ui.page({detail:ui.text("old")})),/no arguments/)
  assert.throws(()=>run(({ui})=>ui.page().title("missing detail")),/Return a UI component/)
  const result = run(({ui})=>{
    const page = ui.page().title("old")
    for(const field of pageModifiers) assert.equal(typeof page[field],"function")
    const menu = ui.dropdown(ui.button("Open").onClick(()=>{})).label("More")
    const drawer = ui.drawer(ui.text("Edit")).title("Drawer").primary(ui.button("Save").onClick(()=>{}))
    return page.detail(ui.dialog(ui.buttonGroup(menu),drawer).title("old").title("Review").secondary("Cancel"))
      .title("New").wide(true).color("mint").preview(ui.kpi(3).format("currency")).compact(ui.text("Hi"))
  })
  assert.deepEqual(result,{
    state:{},title:"New",wide:true,color:"mint",preview:{kpi:"$3.00"},compact:{text:"Hi"},
    detail:{title:"Review",secondary:"Cancel",dialog:[
      {buttonGroup:[{label:"More",dropdown:[{button:"Open",key:"auto-0",onClick:{script:"onClick:auto-0"}}]}]},
      {drawer:[{text:"Edit"}],title:"Drawer",primary:{button:"Save",key:"auto-1",onClick:{script:"onClick:auto-1"}}}
    ]}
  })
})

test("deferred handlers use final keys, preserve auto order and rerender", () => {
  const Page = ({ui,state}) => ui.page()
    .preview(ui.button("Open").onClick(()=>state.action="open").key("preview"))
    .compact(ui.text(state.action))
    .detail(ui.column(
      ui.input("q").onChange(()=>state.action="change").key("search").onSubmit(()=>state.action="submit"),
      ui.button("Next").onClick(()=>state.action="old").onClick(()=>state.action="next"),
      ui.iconButton("plus").onClick(()=>state.action="add")
    ))
  const initial = () => ({action:"waiting",q:""})
  const {preview,compact,detail:{column}} = run(Page,"mount",initial())
  assert.deepEqual(compact,{text:"waiting"})
  assert.equal(preview.onClick.script,"onClick:preview")
  assert.equal(column[0].onSubmit.script,"onSubmit:search")
  assert.equal(column[0].onChange.script,"onChange:search")
  assert.equal(column[1].onClick.script,"onClick:auto-0")
  assert.equal(column[2].onClick.script,"onClick:auto-1")
  for(const [event,action] of Object.entries({
    "onClick:preview":"open","onChange:search":"change","onSubmit:search":"submit",
    "onClick:auto-0":"next","onClick:auto-1":"add"
  })) assert.deepEqual(run(Page,event,initial()).compact,{text:action})
})

test("modifier methods are shared by kind and duplicate final handlers fail", () => {
  run(({ui})=>{
    assert.equal(ui.text("x").color,ui.text("y").color)
    assert.equal(ui.column().minWidth,ui.column().minWidth)
    assert.equal(ui.text("x").onClick,undefined)
    assert.equal(ui.button("x").onSubmit,undefined)
    return ui.text("ok")
  })
  assert.throws(()=>run(({ui})=>ui.row(
    ui.button("A").onClick(()=>{}).key("same"),
    ui.button("B").key("same").onClick(()=>{})
  )),/Duplicate handler onClick:same/)
})
