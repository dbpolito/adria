import test from "node:test"
import assert from "node:assert/strict"
import {readFile,mkdtemp,writeFile,rm} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {gallerySource} from "./large-page.mjs"
import {app,run} from "./native.mjs"
import {execFileSync} from "node:child_process"
import {fileURLToPath} from "node:url"

const compile = (...names) => JSON.parse(execFileSync(app,["--compile-page",...names.map(name=>`examples/${name}.js`)],{
  cwd:fileURLToPath(new URL("..",import.meta.url)),encoding:"utf8",timeout:10000,stdio:"pipe"
}))

const {widgets} = JSON.parse(await readFile(new URL("../examples/apps.json",import.meta.url)))
const call = async (id,action,items=widgets) => JSON.parse(await run({id,action,widgets:items})).patches

test("notifications stay outside patches and require a successful action",async()=>{
  const invoke=(program,action="onClick:save")=>run({id:"sample",action,widgets:[{id:"sample",program,state:{}}]})
  const source=`export default function Sample({ui,notify}) {
    return ui.button("Save").key("save").onClick(()=>notify("Contacts","Saved"))
  }`
  assert.equal(JSON.parse(await invoke(source,"mount")).notification,undefined)
  const result=JSON.parse(await invoke(source))
  assert.equal(result.notification,"Contacts: Saved")
  assert.equal(result.patches[0].notification,undefined)
  assert.equal(JSON.parse(await invoke('notify("Ready")')).notification,"Ready")
  assert.equal(JSON.parse(await invoke('notify("First");notify("Last");return update({title:"OK"})')).notification,"Last")
  await assert.rejects(invoke(source.replace('return ui.button','notify("Oops");return ui.button'),"mount"),/inside an action/)
  await assert.rejects(invoke('notify("Failed"); throw Error("Stopped")'),/Stopped/)
  for(const message of ["","line\nbreak","x".repeat(181)]){
    await assert.rejects(invoke(`notify(${JSON.stringify(message)})`),/single-line/)
  }
})

test("linked routes and reusable components receive notify",async()=>{
  const program=`export default function Sample({ui}) {
// @adria-page Home
function Home({ui,notify}) {
  const Save=ui.component((props,{ui,notify})=>ui.button("Save").key("save").onClick(()=>notify(props.message)))
  return ui.column(Save({message:"Saved"}),ui.button("Open").key("open").onClick(()=>notify("Opened")))
}
// @adria-main
  return ui.routes("view",ui.route("home",Home))
}`
  for(const [key,message] of [["save","Saved"],["open","Opened"]]){
    const reply=await run({id:"sample",action:"onClick:"+key,widgets:[{id:"sample",program,state:{view:"home"}}]})
    assert.equal(JSON.parse(reply).notification,message)
  }
})

test("large generated page compiles, handles a callback and rejects oversized UTF-8",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"adria-pages-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,"gallery.js")
  const source=gallerySource()
  await writeFile(file,source+'\nexport const defaults = {"count":0}')
  const {widgets:[page]}=JSON.parse(execFileSync(app,["--compile-page",file],{cwd:dir,encoding:"utf8",timeout:10000}))
  assert.equal(page.program,source)
  assert.equal(page.detail.column[1].text,"0")
  assert.equal(page.detail.column.length,202)
  assert.ok(Buffer.byteLength(JSON.stringify(page.detail))>64000)
  const [patch]=await call(page.id,"onClick:next",[page])
  assert.equal(patch.state.count,1)
  assert.equal(patch.detail.column[1].text,"1")
  page.program=source.replace("Example 0","é".repeat(40000))
  assert.ok(page.program.length<131072)
  assert.ok(Buffer.byteLength(page.program)>131072)
  await assert.rejects(call(page.id,"mount",[page]),/131072 UTF-8 bytes/)
})

test("counter loads external state and dispatches unkeyed callbacks across rerenders",async()=>{
  const {widgets} = compile("counter")
  const [counter] = widgets
  assert.equal(counter.state.count,0)
  counter.initialState = structuredClone(counter.state)
  for(const [button,count] of [[2,1],[2,2],[3,0]]) {
    const [patch] = await call(counter.id,counter.detail.column[button].onClick.script,widgets)
    assert.equal(patch.detail.column[1].text,String(count))
    Object.assign(counter.state,patch.state)
    counter.detail = patch.detail
    assert.equal(counter.state.count,count)
  }
  assert.throws(()=>compile("counter","counter"))
})

test("greeting uses external state and resets both fields after submission",async()=>{
  const {widgets} = compile("fluent")
  const [page] = widgets
  const initial = {name:"",greeting:"Hello!"}
  assert.deepEqual(page.state,initial)
  page.initialState = {name:"Lin",greeting:"Welcome, Lin!"}
  page.state.name = " Ada "
  const [greet] = await call(page.id,page.detail.column[1].onSubmit.script,widgets)
  assert.deepEqual(greet.state,{greeting:"Hello, Ada!"})
  assert.equal(greet.detail.column[0].text,"Hello, Ada!")
  Object.assign(page.state,greet.state)
  page.detail = greet.detail
  const [reset] = await call(page.id,page.detail.column[2].row[1].onClick.script,widgets)
  assert.deepEqual(reset.state,page.initialState)
  assert.equal(reset.detail.column[0].text,page.initialState.greeting)
})

test("nested initial state stays independent through edits and rerenders",async()=>{
  const id = "records"
  const program = `export default function Records({ui,state,initialState,share}) {
    return ui.column(
      ui.text(state.rows[0].value + "/" + initialState.rows[0].value),
      ui.button("Edit").key("edit").onClick(()=>{
        state.rows[0].value++
        state.before = initialState.rows[0].value
        initialState.rows[0].value = 99
      }),
      ui.button("Reset").key("reset").onClick(()=>state.rows = initialState.rows),
      ui.button("Save baseline").key("save").onClick(()=>share("records",{initialState:state}))
    )
  }`
  const page = {id,program,state:{rows:[{value:4}]}}
  const click = key => call(id,"onClick:"+key,[page])
  const [first] = await click("edit")
  assert.deepEqual(first.state,{rows:[{value:5}],before:4})
  assert.equal(first.detail.column[0].text,"5/4")
  assert.ok(!("initialState" in first))
  page.initialState = page.state
  page.state = first.state
  const [second] = await click("edit")
  assert.equal(second.detail.column[0].text,"6/4")
  Object.assign(page.state,second.state)
  const [reset] = await click("reset")
  assert.deepEqual(reset.state,{rows:[{value:4}]})
  assert.equal(reset.detail.column[0].text,"4/4")
  await assert.rejects(click("save"),/Scripts can only update existing widgets/)
})

test("mount fills nested defaults and repairs types without overwriting saved values",async()=>{
  const id = "preferences"
  const program = `export default function Preferences({ui,state,initialState,widget}) {
    return ui.column(
      ui.text(JSON.stringify(state)),
      ui.text(JSON.stringify(initialState)),
      ui.text(JSON.stringify(widget("preferences").state)),
      ui.button("Edit").key("edit").onClick(()=>state.edited=true)
    )
  }`
  const initialState = {
    prefs:{theme:"light",enabled:true,limit:10,label:"default",nested:{color:"blue"}},
    rows:[{id:1,name:"first"}],tags:["new"],optional:null,empty:null,
    count:1,active:true,profile:{name:"Guest"},items:[],title:"Default",added:"new"
  }
  const state = {
    prefs:{theme:"dark",enabled:false,limit:0,label:"",nested:{extra:1}},
    rows:[{id:2}],tags:[],optional:{value:1},empty:null,extra:"keep",
    count:"2",active:0,profile:[],items:{},title:null
  }
  const page = {id,program,state,initialState}
  const [mount] = await call(id,"mount",[page])
  const changes = {
    prefs:{...state.prefs,nested:{extra:1,color:"blue"}},
    count:1,active:true,profile:{name:"Guest"},items:[],title:"Default",added:"new"
  }
  assert.deepEqual(mount.state,changes)
  const hydrated = {...state,...changes}
  const rendered = mount.detail.column.slice(0,3).map(node=>JSON.parse(node.text))
  assert.deepEqual(rendered,[hydrated,initialState,hydrated])
  const [repeat] = await call(id,"mount",[{...page,state:hydrated}])
  assert.deepEqual(repeat.state,{})
  const [edit] = await call(id,"onClick:edit",[page])
  assert.deepEqual(edit.state,{edited:true})
  assert.deepEqual(JSON.parse(edit.detail.column[0].text),{...state,edited:true})
})

test("mount never follows inherited properties when filling defaults",async()=>{
  const id = "safe"
  const initialState = JSON.parse('{"prefs":{"__proto__":{"leak":1},"constructor":{"prototype":{"leak":1}},"color":"red"}}')
  const program = `export default function Safe({ui,state}) {
    return ui.text(state.prefs.color + "/" + typeof ({}).leak + "/" + typeof state.prefs.leak)
  }`
  const [patch] = await call(id,"mount",[{id,program,initialState,state:{prefs:{}}}])
  assert.equal(patch.detail.text,"red/undefined/undefined")
})

test("persistent worker recovers from an error and isolates interpreter globals",()=>{
  const input = ["Array.prototype.leak=42; throw Error('failure')","return update({state:{value:typeof [].leak}})"]
    .map(action=>JSON.stringify({id:"x",action,widgets:[{id:"x"}]})+"\n").join("")
  const lines = execFileSync(app,["--worker"],{input,encoding:"utf8",timeout:3000}).trim().split("\n")
  assert.match(lines[0],/^!/)
  assert.equal(JSON.parse(lines[1]).patches[0].state.value,"undefined")
})

test("cached worker code uses fresh globals and bindings and respects source edits",()=>{
  const program=`const prior=typeof [].leak; Array.prototype.leak=42; return update({state:{value:prior+state.n}})`
  const input=[program,program,program.replace('42','43').replace('prior+','"edited"+'),program]
    .map((program,n)=>JSON.stringify({id:"x",action:"draw",widgets:[{id:"x",program,state:{n}}]})+"\n").join("")
  const output=execFileSync(app,["--worker"],{input,encoding:"utf8",timeout:3000})
  assert.deepEqual(output.trim().split("\n").map(line=>JSON.parse(line).patches[0].state.value),
    ["undefined0","undefined1","edited2","undefined3"])
})

test("publish changes two widgets and preserves surrounding nodes",async()=>{
  const board=structuredClone(widgets)
  board[0].state.deals[0].column="Won"
  const ops=await call("pipeline","publish",board)
  assert.equal(ops[0].state.revenue,"$11,600")
  assert.equal(ops[2].update,"revenue")
  assert.deepEqual(ops[3].detail.sidebar[0].column[1].bars,[2800,5300,11600])
  assert.equal(ops[3].detail.sidebar.length,board[1].detail.sidebar.length)
})
test("custom art, spreadsheet and chat run in the interpreter",async()=>{
  assert.equal((await call("custom","draw"))[0].detail.tabs[0].column[0].canvas.length,7)
  assert.equal((await call("budget","calculate"))[0].state.total,"$5,140")
  const board=structuredClone(widgets)
  board.find(w=>w.id==="messages").state.draft="hello"
  assert.equal((await call("messages","post",board))[1].detail.column[0].column.length,3)
})
test("expression console only writes its designated output",async()=>{
  const board=structuredClone(widgets)
  const execute=async()=>JSON.parse(await run({id:"custom",action:"expr",resultField:"out",widgets:board}))
  assert.equal(JSON.parse((await execute()).state.out).deals.length,5)
  board.at(-1).state.expr="update({title:'other'})"
  assert.deepEqual(Object.keys((await execute()).state),["out"])
})
test("the shipped worker reads UTF-8 from stdin and emits only JSON",()=>{
  const result=execFileSync(app,["--worker"],{input:JSON.stringify({widgets,id:"custom",action:"draw"})+"\n",timeout:3000})
  assert.equal(JSON.parse(result).patches[0].detail.tabs[0].column[0].canvas.length,7)
})
test("schedule navigates across years, adds and removes local events",async()=>{
  const {widgets}=JSON.parse(await readFile(new URL("../examples/schedule.json",import.meta.url)))
  const w=widgets[0]
  async function act(event) {
    for(const {state,detail} of await call(w.id,event,widgets)){
      if(state) Object.assign(w.state,state)
      if(detail) w.detail=detail
    }
  }
  await act("next")
  assert.equal(w.state.year,"2027")
  w.state.title="Test"
  await act("add")
  assert.equal(w.state.count,1)
  assert.equal(w.state.events.length,2)
  await act("remove:1")
  assert.equal(w.state.count,0)
  await act("prev")
  assert.equal(w.state.year,"2026")
})
test("no ambient host tools, runaway loops or removals",async()=>{
  const script=source=>call("a",source,[{id:"a"}])
  for (const code of ["return process.env","return fetch('https://example.org')","return {remove:'a'}","while(true){}","return replace('x',{key:'x',text:'x'})"])
    await assert.rejects(script(code))
  assert.equal((await script("return update({state:{x:5}})"))[0].state.x,5)
})
