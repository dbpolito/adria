import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises'
import {createInterface} from 'node:readline'
import {DatabaseSync} from 'node:sqlite'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {app} from './native.mjs'
import {checkLedger,checkScene,permission,scenarios,transaction,writeFixture} from './behavior-fixtures.mjs'

async function persisted(root){
  const files={}
  for(const entry of await readdir(root,{recursive:true,withFileTypes:true})){
    if(!entry.isFile() || /^state\.sqlite($|-)/.test(entry.name)) continue
    const path=join(entry.parentPath,entry.name)
    files[path]=await readFile(path,'utf8')
  }
  const db=new DatabaseSync(join(root,'state.sqlite'),{readOnly:true})
  try{
    const tables={}
    for(const name of ['workspace','app_state','adria_migrations','adria_migration_runs','app_ledger__entries']){
      tables[name]=db.prepare(`SELECT * FROM ${name}`).all()
    }
    return {files,tables}
  }finally{db.close()}
}

test('headless actions, navigation, validation and previews stay speculative',{timeout:15000},async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-baseline-'))
  let child
  t.after(()=>{
    child?.kill()
    return rm(dir,{recursive:true,force:true,maxRetries:5})
  })
  const root=join(dir,'Test.workspace')
  const env={...process.env,HOME:dir,USERPROFILE:dir}
  const renderGuard={...transaction,id:'guard',initial:{count:0},program:`export default function Guard({ui,db,state,share}){
    if(state.count===1) db.table("entries").insert({name:"Render"})
    if(state.count===2) share("counter",{state:{count:42}})
    return ui.button("Run").key("run").onClick(()=>{state.count++})
  }`}
  const pages=await Promise.all([...scenarios,transaction,permission,renderGuard].map(s=>writeFixture(dir,s)))
  execFileSync(app,['--init-workspace',root,...pages],{env})
  const compile=()=>JSON.parse(execFileSync(app,['--compile-workspace',root],{env}))
  const before=compile()
  const disk=await persisted(root)
  child=spawn(app,['--mcp','--workspace',root],{env})
  const output=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  const send=message=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
  let seq=0
  async function request(method,params){
    const id=++seq
    send({id,method,params})
    const {value}=await output.next()
    assert.ok(value,'MCP server exited')
    const reply=JSON.parse(value)
    assert.equal(reply.id,id)
    assert.ok(!reply.error,value)
    return reply.result
  }
  await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}})
  send({method:'notifications/initialized'})
  const tool=(name,args={})=>request('tools/call',{name,arguments:args})
  const canvas=async()=> (await tool('get_canvas')).structuredContent
  const live=await canvas()
  assert.equal(live.revision,disk.tables.workspace[0].revision)
  async function call(name,args,check){
    const result=await tool(name,args)
    if(!result.isError) assert.ok(result.structuredContent,JSON.stringify(result))
    check(result)
    assert.deepEqual(await persisted(root),disk,`${name} changed persisted data`)
    assert.deepEqual(await canvas(),live,`${name} changed the live canvas`)
  }
  for(const scenario of scenarios){
    const {id,action,edit,back}=scenario
    await call('simulate_action',{id,action,state:edit},result=>checkScene(result.structuredContent.widget,scenario,true))
    if(back) await call('test_workflow',{id,steps:[{action},{action:back}]},result=>checkScene(result.structuredContent.widget,scenario,false))
  }
  const denied=pattern=>result=>{
    assert.equal(result.isError,true)
    assert.match(result.content[0].text,pattern)
  }
  await call('simulate_action',{id:permission.id,action:permission.action,fixtures:permission.fixtures},denied(/Offline fixtures cannot call tools/))
  // The worker renders before and after dispatch, even on non-mount requests.
  for(const count of [0,1,2]){
    await call('simulate_action',{id:'guard',action:'onClick:run',state:{count}},
      denied(count===2?/Share changes in an event handler/:/Write records in an event handler/))
  }
  const {id,action,commit}=transaction
  await call('simulate_action',{id,action},denied(/Ledger rejected/))
  await call('simulate_action',{id,action:commit},result=>checkLedger(result.structuredContent.widget,1))
  const files=[{path:'migrations/2026_12_28_000002_seed.js',content:`export default function Seed({db}){
    db.table("entries").insert({name:"Draft"})
  }`}]
  const source=`export default function Ledger({ui,db}){
    const name=db.table("entries").find(1).name
    return ui.text("Proposed "+name)
  }`
  const rejected=source.replace('return ui.text("Proposed "+name)','throw Error("Rejected "+name)')
  for(const name of ['validate_app','preview_changes']){
    await call(name,{id,source:rejected,files},denied(/Rejected Draft/))
    await call(name,{id,source,files},({structuredContent:result})=>{
      if(name==='validate_app') assert.equal(result.widget.detail.text,'Proposed Draft')
      else assert.match(result.diff,/Proposed/)
    })
  }
  await call('render_app',{id},result=>checkLedger(result.structuredContent.widget,0))
  const closed=once(child,'close')
  child.stdin.end()
  assert.deepEqual(await closed,[0,null])
  assert.deepEqual(await persisted(root),disk)
  assert.deepEqual(compile(),before)
})
