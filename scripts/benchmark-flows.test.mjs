import test from "node:test"
import assert from "node:assert/strict"
import {mkdtemp,rm,writeFile} from "node:fs/promises"
import {promisify} from "node:util"
import {execFile} from "node:child_process"
import {join} from "node:path"
import {tmpdir} from "node:os"

async function replay(dir,name,program){
  await writeFile(join(dir,name+".sources.json"),JSON.stringify({[`apps/${name}/index.js`]:program}))
  const {stdout}=await promisify(execFile)(process.execPath,["scripts/benchmark-agents.mjs",name],{
    env:{...process.env,ADRIA_BENCH_REPLAY:dir,ADRIA_BENCH_OUT:""},timeout:30000
  }).catch(error=>{if(error.code===1 && error.stdout) return error;throw error})
  return JSON.parse(stdout)
}

// Exercise replay in CI without ACP, credentials, model calls or existing apps.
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
