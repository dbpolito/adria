import test from "node:test"
import assert from "node:assert/strict"
import {mkdtemp,rm,writeFile} from "node:fs/promises"
import {promisify} from "node:util"
import {execFile} from "node:child_process"
import {join} from "node:path"
import {tmpdir} from "node:os"
import {dashboard,summarize} from "./benchmark-dashboard.mjs"
import {app} from "./native.mjs"
import {studio,studioNames} from "./benchmark-studio.mjs"

test("studio replay catches a broken filter while preserving SQLite notes and drafts",async t=>{
  assert.equal(studioNames.length,10)
  for(const name of studioNames){
    const {records,prompts}=studio(name)
    assert.equal(new Set(records.map(r=>r.id)).size,32)
    assert.equal(prompts.length,21)
  }
  const dir=await mkdtemp(join(tmpdir(),"adria-studio-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const source=`export default function Support({ui,state,query,tools,db}){
    const feed=tools?.support?.list?query("feed",()=>tools.support.list()):null
    const rows=(feed?.data?.records??[]).filter(r=>r.name.toLowerCase().includes(state.term.toLowerCase()))
    const notes=db.table("notes")
    return ui.column(ui.input("term"),ui.button("Clear").key("clearSearch").onClick(()=>state.term=""),
      ...(rows.length?rows.map(r=>ui.text(r.name)):[ui.text("No matches")]),
      ui.input("draft"),ui.button("Save").key("saveNote").onClick(()=>{
        notes.insert({body:state.draft,owner:"Ana"});state.draft=""
      }),...notes.get().map(n=>ui.text(n.body)))
  }
export const defaults = {"term":"","draft":""}`
  const files=[{path:"migrations/20261010000000_notes.js",content:`export default function Notes({schema}){
    schema.create("notes",t=>{t.id();t.string("body");t.string("owner")})
  }`}]
  const save=(i,source)=>writeFile(join(dir,`studio-support-${i}.json`),JSON.stringify({source,files}))
  await save(1,source)
  for(const broken of [false,true]){
    await save(2,broken?source.replace("state.term.toLowerCase()",`""`):source)
    const {stdout}=await promisify(execFile)(process.execPath,["scripts/benchmark-agents.mjs","studio-support"],{
      env:{...process.env,ADRIA_BENCH_REPLAY:dir,ADRIA_STUDIO_TURNS:"2",ADRIA_BENCH_OUT:""},timeout:30000
    }).catch(error=>{if(error.code===1 && error.stdout) return error;throw error})
    const report=JSON.parse(stdout)
    assert.equal(report.passed,!broken,stdout)
    const checks=report.turns[1].checks
    assert.equal(checks.empty,!broken)
    assert.ok(checks.draft && checks.records && checks.rollback)
  }
})

test("benchmark dashboard separates missing costs from zero and aggregates each turn once",async t=>{
  const turn={checks:{draft:true,rollback:true},usage:{outputTokens:500},layouts:{420:{warnings:["private"],detailNodes:8}}}
  const report={name:"journey",model:"demo",passed:true,turns:[turn,turn],usage:turn.usage,calls:3,failures:0}
  const row=summarize(report,"baseline",{demo:{outputTokens:2}})
  assert.equal(row.output,1000)
  assert.equal(row.cost,0.002)
  assert.equal(row.warnings,2)
  assert.equal(row.preservation,"2/2")
  assert.equal(summarize(report,"unknown").cost,null)
  const dir=await mkdtemp(join(tmpdir(),"adria-dashboard-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const path=join(dir,"Benchmarks.js")
  const source=dashboard([row])
  assert.doesNotMatch(source,/private/)
  await writeFile(path,source)
  const {stdout}=await promisify(execFile)(app,["--compile-page",path])
  assert.match(stdout,/baseline/)
})

async function replay(dir,name,program){
  await writeFile(join(dir,name+".sources.json"),JSON.stringify({[`apps/${name}/index.js`]:program}))
  const {stdout}=await promisify(execFile)(process.execPath,["scripts/benchmark-agents.mjs",name],{
    env:{...process.env,ADRIA_BENCH_REPLAY:dir,ADRIA_BENCH_OUT:""},timeout:30000
  }).catch(error=>{if(error.code===1 && error.stdout) return error;throw error})
  return JSON.parse(stdout)
}

// Exercise replay in CI without ACP, credentials, model calls or existing apps.
test("recovery replay handles missing grants, HTTP errors, retry and refresh",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"adria-flow-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const source=`export default function Recovery({ui,tools,query}){
    const result=tools?.shipping?.list ? query("packages",async()=>(await tools.shipping.list({})).packages) : null
    return ui.column(result && ui.toolbar("Deliveries",ui.button("Refresh").onClick(()=>result.refresh())),
      ui.queryView(result,items=>ui.text(items[0].name)))
  }`
  const result=await replay(dir,"recovery",source)
  assert.equal(result.passed,true,JSON.stringify(result))
  assert.equal(result.checks.recovered,true)
})

test("draft replay starts with existing live state instead of the exported defaults",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"adria-flow-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const source=`export default function Draft({ui,state}){
    return ui.column(ui.input("text"),ui.button("Save").onClick(()=>state.saved=state.text),
      ui.button("Uppercase").onClick(()=>state.text=state.text.toUpperCase()))
  }
export const defaults = {"text":"","saved":"","untouched":0}`
  const result=await replay(dir,"draft",source)
  assert.equal(result.passed,true,JSON.stringify(result))
  assert.equal(result.checks.preserved,true)
})

test("flow replay recreates a granted approval app and detects false success",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"adria-flow-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const source=`export default function Approval({ui,state,tools}){
    if(state.sent) return ui.text("Approved")
    return ui.column(ui.text("Pending"),ui.text(state.error),
      ui.button("Approve").confirm("Approve purchase?").onClick(async()=>{
        const result=await tools.purchasing.approve({requestId:"PO:α / 42"})
        if(result.ok) state.sent=1
        else state.error=result.error
      }))
  }
export const defaults = {"sent":0,"error":""}`
  const good=await replay(dir,"approval",source)
  assert.equal(good.passed,true,JSON.stringify(good))
  assert.equal(good.checks.persisted,true)
  assert.equal(good.calls,0)
  const bad=await replay(dir,"approval",source.replace("if(result.ok)","if(result)"))
  assert.equal(bad.passed,false)
  assert.equal(bad.checks.retry,false)
})

test("inbox replay verifies filtering, opaque IDs and refreshed data",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"adria-flow-"))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const source=`export default function Inbox({ui,state,tools,query,literal}){
    if(!tools?.support?.list) return ui.text("Connect")
    const result=query("tickets",()=>tools.support.list({}))
    const rows=(result.data?.tickets??[]).filter(t=>(t.subject+t.customer).toLowerCase().includes(state.q.toLowerCase()))
    return ui.column(ui.input("q").onChange(()=>{}),ui.button("Refresh").onClick(()=>result.refresh()),
      rows.length ? ui.virtualList(rows,r=>ui.text(r.subject)).virtual(["subject"])
        .onItemClick(r=>ui.drawer(ui.text(literal(r.subject)),ui.text(r.customer),ui.text(r.id)).secondary("Close"))
        : ui.text("No matches"))
  }
export const defaults = {"q":""}`
  const result=await replay(dir,"inbox",source)
  assert.equal(result.passed,true,JSON.stringify(result))
  assert.equal(result.checks.refresh,true)
})
