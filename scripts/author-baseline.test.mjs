import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {app} from './native.mjs'
import {checkLedger,checkScene,permission,scenarios,transaction,writeFixture} from './behavior-fixtures.mjs'

test('headless baseline actions, navigation and SQLite changes stay speculative',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-baseline-'))
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:5}))
  const root=join(dir,'Test.workspace')
  const env={...process.env,HOME:dir,USERPROFILE:dir}
  const pages=await Promise.all([...scenarios,transaction,permission].map(s=>writeFixture(dir,s)))
  execFileSync(app,['--init-workspace',root,...pages],{env})
  const compile=()=>JSON.parse(execFileSync(app,['--compile-workspace',root],{env}))
  const before=compile()
  const requests=[
    {id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}}},
    {method:'notifications/initialized'}
  ]
  const checks=new Map()
  function call(name,args,check){
    const id=requests.length
    requests.push({id,method:'tools/call',params:{name,arguments:args}})
    checks.set(id,check)
  }
  for(const scenario of scenarios){
    const {id,action,edit,back}=scenario
    call('simulate_action',{id,action,state:edit},result=>checkScene(result.structuredContent.widget,scenario,true))
    if(back) call('test_workflow',{id,steps:[{action},{action:back}]},result=>checkScene(result.structuredContent.widget,scenario,false))
  }
  const denied=pattern=>result=>{
    assert.equal(result.isError,true)
    assert.match(result.content[0].text,pattern)
  }
  call('simulate_action',{id:permission.id,action:permission.action,fixtures:permission.fixtures},denied(/Offline fixtures cannot call tools/))
  const {id,action,commit}=transaction
  call('simulate_action',{id,action},denied(/Ledger rejected/))
  call('simulate_action',{id,action:commit},result=>checkLedger(result.structuredContent.widget,1))
  call('render_app',{id},result=>checkLedger(result.structuredContent.widget,0))
  const input=requests.map(message=>JSON.stringify({jsonrpc:'2.0',...message})).join('\n')+'\n'
  const replies=execFileSync(app,['--mcp','--workspace',root],{input,env,encoding:'utf8',timeout:15000})
  for(const line of replies.trim().split('\n')){
    const {id,result,error}=JSON.parse(line)
    assert.ok(!error,line)
    if(id===1) continue
    assert.ok(result.structuredContent || result.isError,line)
    checks.get(id)(result)
    checks.delete(id)
  }
  assert.equal(checks.size,0)
  assert.deepEqual(compile(),before)
})
