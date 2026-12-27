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

test("catalog covers native kinds and the worker SDK fits the source budget", () => {
  const context = readFileSync(new URL("./context.js", import.meta.url), "utf8")
  assert.ok(Buffer.byteLength(context+sdk)<=32768)
  assert.deepEqual(Object.keys(modifiers),components)
  const board = readFileSync(new URL("../app/board.blood", import.meta.url), "utf8")
  const kinds = board.match(/fn container_kind\([^}]+?one_of\(kind, (\[[^\]]+\])/)[1]
  assert.deepEqual(containers,JSON.parse(kinds))
  for(const [kind,fields] of Object.entries(modifiers)) {
    assert.equal(new Set(fields).size,fields.length,kind)
    for(const field of fields) assert.ok(modifierHelp(kind,field)?.[1],kind+'.'+field)
    assert.ok(!fields.includes(kind))
    for(const [name,kinds] of Object.entries({
      onChange:change, onSubmit:submit, description:feedback, error:feedback, prefix:entries, suffix:entries
    })) assert.equal(fields.includes(name),kinds.includes(kind),kind+"."+name)
    assert.equal(fields.includes("onClick"),["button","iconButton"].includes(kind),kind)
  }
})

test("every kind chains, preserves payload shape and rejects legacy props", () => {
  const data = [[1,2],[3,4]]
  const nodes = render(({ui})=>components.map(kind=>{
    const container = containers.includes(kind)
    const value = container ? [ui.text("a"),ui.text("b")] : ["text","kpi"].includes(kind) ? "abc" : data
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
      ["text","kpi"].includes(kind) ? "abc" : data,kind)
    assert.equal(nodes[i].key,kind)
    assert.equal(nodes[i].show,"flag")
    assert.equal(nodes[i].equals,2)
  }
})

test("emptyState composes existing controls and retains callback keys",()=>{
  const Page=({ui,state})=>state.added ? ui.text("Created") :
    ui.emptyState("No projects","Create one.",ui.button("Create").key("create").onClick(()=>state.added=1))
  const empty=run(Page).detail
  assert.equal(empty.card[2].buttonGroup[0].onClick.script,"onClick:create")
  assert.equal(run(Page,"onClick:create").detail.text,"Created")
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
    assert.equal(node.onChange?.script, change.includes(key) && !["input","number"].includes(key) ? "mount" : undefined, key)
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
    assert.equal(ui.column().minWidth,undefined)
    assert.equal(ui.text("x").onClick,undefined)
    assert.equal(ui.button("x").onSubmit,undefined)
    return ui.text("ok")
  })
  assert.throws(()=>run(({ui})=>ui.row(
    ui.button("A").onClick(()=>{}).key("same"),
    ui.button("B").key("same").onClick(()=>{})
  )),/Duplicate handler onClick:same/)
})
