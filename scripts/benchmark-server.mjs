// From the project root: node scripts/benchmark-server.mjs [executable] [rounds]
// Sequential loopback requests through JSON decoding, excluding setup and warmup.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createInterface} from 'node:readline'
import {app} from './native.mjs'

const executable=resolve(process.argv[2]??app)
const rounds=Number(process.argv[3]??30)
assert.ok(Number.isSafeInteger(rounds) && rounds>0,'Expected a positive number of rounds')
const warmup=3
const samples=new Map()

async function benchmark(server){
  const lines=createInterface({input:server.stdout})
  const {value}=await lines[Symbol.asyncIterator]().next()
  assert.ok(value,'Server exited before listening')
  const link=new URL(value)
  assert.equal(link.hostname,'127.0.0.1')
  let token=link.hash.slice(1)
  let round=-warmup
  async function request(name,path,body){
    const start=performance.now()
    const response=await fetch(`${link.origin}/api/v1/${path}`,{
      method:body===undefined?'GET':'POST',body:JSON.stringify(body),
      headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(10000)
    })
    const result=await response.json()
    const ms=performance.now()-start
    assert.equal(response.status,200,`${name}: ${result.error??response.status}`)
    if(round>=0){
      if(!samples.has(name)) samples.set(name,[])
      samples.get(name).push(ms)
    }
    return result
  }
  token=(await request('pair','pair',{})).token
  let board=await request('workspace','workspace')
  const widget=id=>board.connected.widgets.find(w=>w.id===id)
  async function act(name,id,action,state){
    const {revision}=board
    board=await request(name,'actions',{revision,id,action,state})
    assert.equal(board.revision,revision+1,name)
    return widget(id)
  }
  for(;round<rounds;round++){
    assert.equal((await request('status','status')).revision,board.revision)
    assert.equal((await request('workspace','workspace')).revision,board.revision)
    const increment=widget('counter').detail.column.find(n=>n.button==='Increment')
    const count=await act('counter increment','counter',increment.onClick.script)
    assert.equal(count.state.count,1)
    const reset=await act('state only','counter',undefined,{count:0})
    assert.equal(reset.state.count,0)

    // Update the same seeded row so the database size stays constant.
    const crm=await act('CRM open','crm','onClick:open-co1')
    assert.equal(crm.state.account,'co1')
    const amount=crm.state.amount==='18000'?'18001':'18000'
    const saved=await act('CRM save','crm','onClick:save',{amount})
    assert.equal(saved.state.route,'accounts')
    assert.ok(saved.detail.column.at(-1).table.some(row=>row[0]==='Northwind' && row[1]===amount))
  }
}

const dir=await mkdtemp(join(tmpdir(),'adria-benchmark-server-'))
try {
  const env={...process.env,HOME:dir,USERPROFILE:dir,ADRIA_PUBLIC_ORIGIN:''}
  const root=join(dir,'bench.workspace')
  execFileSync(executable,['--init-workspace',root,'examples/counter.js','examples/crm.js'],{env})
  const child=spawn(executable,['serve','--workspace',root,'--port','0'],{env,stdio:['ignore','pipe','inherit']})
  try {
    await benchmark(child)
  } finally {
    if(child.exitCode===null && child.signalCode===null){
      const exited=once(child,'exit')
      child.kill()
      await exited
    }
  }
} finally {
  await rm(dir,{recursive:true,force:true,maxRetries:5})
}

console.log(`${executable}: ${rounds} rounds after ${warmup} warmups`)
console.table(Object.fromEntries(Array.from(samples,([name,times])=>{
  times.sort((a,b)=>a-b)
  const percentile=p=>Number(times[Math.ceil(times.length*p)-1].toFixed(2))
  return [name,{p50_ms:percentile(.5),p95_ms:percentile(.95)}]
})))
