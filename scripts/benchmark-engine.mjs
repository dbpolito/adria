// node scripts/benchmark-engine.mjs [path-to-adria] [rounds]
import assert from 'node:assert/strict'
import {channel} from 'node:diagnostics_channel'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {createEngine} from '../engine/index.mjs'
import {nativeWorkspace} from '../engine/native.mjs'
import {app} from './native.mjs'

const binary=resolve(process.argv[2]??app)
const rounds=Number(process.argv[3]??20)
assert(Number.isSafeInteger(rounds) && rounds>0)
const dir=await mkdtemp(join(tmpdir(),'adria-bench-'))
try{
  const store=nativeWorkspace({binary,root:join(dir,'Bench.workspace')})
  await store.initialize()
  const engine=createEngine({version:1,identify:()=>({team:'bench',user:'owner'}),
    authorize:()=>true,storage:()=>store,limits:()=>({perMinute:Number.MAX_SAFE_INTEGER}),audit:()=>{}})
  const {request}=await engine.open('session','counter')
  const source='export default function Counter({ui}){return ui.text("Counter")}'
  await request('create',{revision:1,source})
  const cases={
    load:()=>request('load'),
    'two simultaneous loads':()=>Promise.allSettled([request('load'),request('load')]),
    workspace:()=>request('workspace')
  }
  const samples=new Map(Object.keys(cases).map(name=>[name,[]]))
  const children=channel('child_process')
  const launches=new Map()
  let count=0
  const countLaunch=()=>count++
  children.subscribe(countLaunch)
  for(let i=0;i<=rounds;i++){
    for(const [name,run] of Object.entries(cases)){
      count=0
      const start=performance.now()
      const result=await run()
      const elapsed=performance.now()-start
      if(Array.isArray(result)){
        if(result.some(item=>item.status==='rejected')) continue
        for(const item of result) assert.equal(item.value.source,source)
      }else if(name==='workspace') assert.equal(result.connected.widgets[0].id,'counter')
      else assert.equal(result.source,source)
      if(i){
        samples.get(name).push(elapsed)
        launches.set(name,(launches.get(name)??0)+count)
      }
    }
  }
  children.unsubscribe(countLaunch)
  console.log(`${rounds} rounds after warmup, elapsed milliseconds per group`)
  for(const [name,times] of samples){
    times.sort((a,b)=>a-b)
    const percentile=p=>times[Math.ceil(times.length*p)-1]?.toFixed(2)
    console.log(`${name}: p50 ${percentile(.5)}, p95 ${percentile(.95)}, launches/group ${launches.get(name)/times.length}, failures ${rounds-times.length}`)
    if(times.length<rounds) process.exitCode=1
  }
}finally{
  await rm(dir,{recursive:true,force:true})
}
