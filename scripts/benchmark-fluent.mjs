// node scripts/benchmark-fluent.mjs (use the existing native worker)
import assert from "node:assert/strict"
import {spawn,spawnSync} from "node:child_process"
import {createInterface} from "node:readline"
import {app} from "./native.mjs"

const warmups=2, samples=10
const id="bench"

// Unroll rows so source size and parsing work scale with the tree.
function program(rows) {
  const children=rows.map(({name,key})=>
    `ui.row(ui.text(state.count).size("title").color("muted"),ui.input("${name}").hint("Name"),ui.button("Save").onClick(save).key("${key}").color("accent")).gap(8)`
  ).join(",\n")
  return `export default function Page({ui,state}){
const save=()=>state.count++
return ui.column(${children}).gap(8)
}`
}

// Compare every full reply to a common independent oracle, including callback
// registration, the state delta and the visible result of the second render.
function expected(rows,count,state) {
  const column=rows.map(({name,key})=>({gap:8,row:[
    {text:String(count),size:"title",color:"muted"},
    {input:name,hint:"Name"},
    {button:"Save",onClick:{script:`onClick:${key}`},key,color:"accent"}
  ]}))
  return {patches:[{update:id,state,detail:{column,gap:8}}]}
}

const worker=spawn(app,["--worker"],{stdio:["pipe","pipe","inherit"]})
const replies=createInterface({input:worker.stdout})[Symbol.asyncIterator]()

function request(action,widget) {
  return JSON.stringify({id,action,widgets:[widget]})+"\n"
}

// A fresh process isolates high-water marks from the other cases. Include the
// VM, allocator, native worker and normalization pass, not just the JS heap.
function peakRSS(widget) {
  if(process.platform!=="darwin") return "n/a"
  const {status,stdout,stderr}=spawnSync("/usr/bin/time",["-l",app,"--worker"],{
    input:request("onClick:save",widget),encoding:"utf8",timeout:5000
  })
  assert.equal(status,0,stderr)
  assert.ok(!stdout.startsWith("!"),stdout.slice(0,200))
  const bytes=stderr.match(/(\d+)\s+maximum resident set size/)?.[1]
  return bytes ? (Number(bytes)/1048576).toFixed(2) : "n/a"
}

async function measure(action,widget,oracle,times) {
  const frame=request(action,widget)
  assert.ok(Buffer.byteLength(frame)<=589824,"Worker request too large")
  const start=performance.now()
  worker.stdin.write(frame)
  const {value,done}=await replies.next()
  const elapsed=performance.now()-start
  assert.ok(!done,"Worker exited before replying")
  if(value.startsWith("!")) throw Error(`${action}: ${value.slice(1)}`)
  const reply=JSON.parse(value)
  assert.deepEqual(reply,oracle)
  times?.push(elapsed)
  return reply.patches[0]
}

function median(times) {
  times.sort((a,b)=>a-b)
  const mid=times.length/2
  return ((times[mid-1]+times[mid])/2).toFixed(3)
}

async function benchmark(size) {
  const rows=Array.from({length:size},(_,i)=>({name:`name${i||""}`,key:`save${i||""}`}))
  const state={count:0,...Object.fromEntries(rows.map(({name})=>[name,""]))}
  const mount=expected(rows,0,{}), click=expected(rows,1,{count:1})
  const widget={id,program:program(rows),state}
  const bytes=Buffer.byteLength(widget.program)
  assert.ok(bytes<=131072,"Page source too large")
  const mounts=[], clicks=[]
  for(let round=-warmups;round<samples;round++) {
    const patch=await measure("mount",widget,mount,round<0 ? undefined : mounts)
    const action=patch.detail.column[0].row[2].onClick.script
    await measure(action,{...widget,state:{...state,...patch.state},detail:patch.detail},click,round<0 ? undefined : clicks)
  }
  const rss=peakRSS({...widget,detail:mount.patches[0].detail})
  console.log([size,1+4*size,bytes,median(mounts),median(clicks),rss].join("\t"))
}

console.log(`Native adria --worker round trips including IPC and normalization; ${warmups} warmups, ${samples} samples per case, medians in ms.`)
console.log("VM heap usage unavailable via worker protocol. Successful sizes fit the 32 MiB heap and 350 ms mount or 700 ms page callback limit.")
console.log("rows\tnodes\tpage_B\tmount_ms\tclick_ms\tclick_peak_RSS_MiB")
try {
  // One column plus four nodes per row; leave room for the count state field.
  for(const size of [1,16,64,127]) await benchmark(size)
  const rows=Array.from({length:100},(_,i)=>({name:`Member ${i}`,amount:i}))
  const table={id,state:{rows},program:`export default function Members({ui,state}){
    return ui.resourceTable(state.rows,[{field:"name"},{field:"amount",format:"number"}])
  }`}
  const grid=[["name","amount"],...rows.map(r=>[r.name,String(r.amount)])]
  const oracle={patches:[{update:id,state:{},detail:{table:grid,options:["text","number"]}}]}
  const times=[]
  for(let round=-warmups;round<samples;round++)
    await measure("mount",table,oracle,round<0 ? undefined : times)
  console.log(`100-record resource table mount: ${median(times)} ms`)
} finally {
  worker.stdin.end()
}
