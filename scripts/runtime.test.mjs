import test from "node:test"
import assert from "node:assert/strict"
import {readFile} from "node:fs/promises"
import {binary,run} from "./native.mjs"
import {execFileSync} from "node:child_process"

const {widgets} = JSON.parse(await readFile(new URL("../examples/apps.json",import.meta.url)))
const call = async (id,action,items=widgets) => JSON.parse(await run({id,action,widgets:items})).patches

test("SDK handlers recompute the page and share only changed state",async()=>{
  const {widgets} = JSON.parse(await readFile(new URL("../examples/showcase.json",import.meta.url)))
  const crm = widgets[0]
  crm.state.name = "A {new} account"
  const [patch,shared] = await call(crm.id,"onClick:add",widgets)
  assert.deepEqual(patch.state,{name:"",count:9})
  assert.equal(patch.data.accounts.length,9)
  assert.deepEqual(shared,{update:"analytics",state:{customers:9}})
  assert.ok(JSON.stringify(patch.detail).includes("A ｛new｝ account"))
  assert.deepEqual(await call("analytics","mount",widgets),[{update:"analytics",state:{}}])
  widgets[2].state.lanes="2,0,1,1,2,2"
  const [board] = await call("projects","onChange:board",widgets)
  assert.equal(board.state.finished,3)
  assert.ok(JSON.stringify(board.detail).includes("3 of 6"))
})

test("persistent worker recovers from an error and isolates interpreter globals",()=>{
  const input = ["Array.prototype.leak=42; throw Error('failure')","return update({state:{value:typeof [].leak}})"]
    .map(action=>JSON.stringify({id:"x",action,widgets:[{id:"x"}]})+"\n").join("")
  const lines = execFileSync(binary,[],{input,encoding:"utf8",timeout:3000}).trim().split("\n")
  assert.match(lines[0],/^!/)
  assert.equal(JSON.parse(lines[1]).patches[0].state.value,"undefined")
})

test("publish changes two widgets and preserves surrounding nodes",async()=>{
  const board=structuredClone(widgets)
  board[0].state.lane="2,0,1,1,2"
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
  const result=execFileSync(binary,[],{input:JSON.stringify({widgets,id:"custom",action:"draw"})+"\n",timeout:3000})
  assert.equal(JSON.parse(result).patches[0].detail.tabs[0].column[0].canvas.length,7)
})
test("schedule navigates across years, adds and removes local events",async()=>{
  const {widgets}=JSON.parse(await readFile(new URL("../examples/schedule.json",import.meta.url)))
  const w=widgets[0]
  async function act(event) {
    for(const {state,data,detail} of await call(w.id,event,widgets)){
      if(state) Object.assign(w.state,state)
      if(data) w.data=data
      if(detail) w.detail=detail
    }
  }
  await act("next")
  assert.equal(w.state.year,"2027")
  w.state.title="Test"
  await act("add")
  assert.equal(w.state.count,1)
  assert.equal(w.data.length,2)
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
