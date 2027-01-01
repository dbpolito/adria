import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'
import * as programs from '../docs/assets/live/programs.js'

function runtime(replies,failAt,failure) {
  const calls=[]
  const memory={buffer:new ArrayBuffer(1024*1024)}
  function record(name) {
    calls.push(name)
    if(calls.length===failAt) throw failure
  }
  function respond(input,length,output) {
    record('invoke')
    const bytes=new TextEncoder().encode(replies.shift())
    new Uint8Array(memory.buffer,output,bytes.length).set(bytes)
    return bytes.length
  }
  return {
    calls,memory,
    blood_alloc(size){record('alloc');return size===512*1024?4096:16},
    blood_free(){record('free')},
    run_page:respond,preview_query:respond,
  }
}

const steps=['alloc','alloc','invoke','free','free']
for(const [index,step] of steps.entries()) {
  test(`worker stops at ${step} (call ${index+1}) and rejects reuse`,()=>{
    const failure=index===2?new WebAssembly.RuntimeError('trap'):Error('host exception')
    const e=runtime(['ok'],index+1,failure)
    for(let i=0;i<2;i++) assert.throws(()=>programs.runRequest(e,{}),error=>error===failure)
    assert.deepEqual(e.calls,steps.slice(0,index+1))
  })
}

test('protocol errors free buffers and allow another request',()=>{
  const e=runtime(['!invalid page','ok'])
  assert.throws(()=>programs.runRequest(e,{}),/invalid page/)
  assert.equal(programs.runRequest(e,{}),'ok')
  assert.deepEqual(e.calls,[...steps,...steps])
})

test('cleanup trap retires the worker without masking a protocol error',()=>{
  const failure=new WebAssembly.RuntimeError('free failed')
  const e=runtime(['!invalid page'],4,failure)
  assert.throws(()=>programs.runRequest(e,{}),/invalid page/)
  assert.throws(()=>programs.runRequest(e,{}),error=>error===failure)
  assert.deepEqual(e.calls,steps.slice(0,4))
})

test('evaluator replaces failed database hosts and reuses a healthy replacement',async()=>{
  const failedInit=runtime([])
  failedInit.__wasm_call_ctors=()=>{throw Error('init failed')}
  const failedQuery=runtime([],3,Error('query failed'))
  const healthy=runtime(['{"value":1}','{"value":2}'])
  const hosts=[failedInit,failedQuery,healthy]
  const messages=[]
  const self={postMessage:message=>messages.push(message)}
  const source=readFileSync(new URL('../docs/assets/live/evaluate.js',import.meta.url),'utf8')
  runInNewContext(source.replace(/^import .*$/m,''),{
    ...programs,self,structuredClone,
    fetch:async()=>({arrayBuffer:()=>new ArrayBuffer(0)}),
    WebAssembly:{
      compile:async()=>({}),
      instantiate:async()=>({instance:{exports:hosts.shift()}}),
      Instance:class {
        exports=runtime(Array(2).fill(['@{}','{"patches":[{"update":"demo","state":{}}]}']).flat())
      },
    },
  })
  const widget={id:'demo',program:'export default function Demo() { // auto\n}'}
  for(let i=0;i<4;i++) await self.onmessage({data:{widget}})
  assert.deepEqual(messages.map(m=>m.error??m.widget.id),['init failed','query failed','demo','demo'])
  assert.deepEqual(failedInit.calls,[])
  assert.deepEqual(failedQuery.calls,steps.slice(0,3))
  assert.deepEqual(healthy.calls,[...steps,...steps])
})

test('browser worker reuses compiled code with isolated VMs and drops failed instances',async()=>{
  const messages=[]
  const self={postMessage:message=>messages.push(message)}
  const source=readFileSync(new URL('../docs/assets/live/evaluate.js',import.meta.url),'utf8')
  const bytes=readFileSync(new URL('../docs/assets/live/worker.wasm',import.meta.url))
  let instances=0,opens=0,calls=0
  runInNewContext(source.replace(/^import .*$/m,''),{
    ...programs,self,structuredClone,
    fetch:async()=>({arrayBuffer:()=>bytes}),
    WebAssembly:{
      compile:WebAssembly.compile,
      Instance:class {
        constructor(module){
          instances++
          const e=new WebAssembly.Instance(module).exports
          this.exports={...e,
            open_script_cache(){opens++;return e.open_script_cache()},
            run_cached_page(...args){calls++;return e.run_cached_page(...args)},
          }
        }
      },
    },
  })
  const program='const prior=typeof [].leak; Array.prototype.leak=42; return update({state:{value:prior+state.n}})'
  async function run(program,n){
    const request={id:'x',action:'draw',widgets:[{id:'x',program,state:{n}}]}
    await self.onmessage({data:{request}})
    const {reply,error}=messages.shift()
    return error??JSON.parse(reply).patches[0].state.value
  }
  assert.equal(await run(program,1),'undefined1')
  assert.equal(await run(program,2),'undefined2')
  assert.equal(await run(program.replace('prior+','"edited"+'),3),'edited3')
  assert.equal(instances,1)
  assert.equal(opens,1)
  assert.equal(calls,3)
  assert.match(await run('throw Error("failed")',4),/failed/)
  assert.equal(await run(program,5),'undefined5')
  assert.equal(instances,2)
  assert.equal(opens,2)
})

// glass.js is appended to the browser host at build time.
const source = readFileSync(new URL('glass.js', import.meta.url), 'utf8')
const frame = {surfaces:[
  {slotId:0x80000000},
  {slotId:0x80000009, visible:true, rect:[0,0,8,8], radii:[1], clip:[0,0,8,8], opacity:1},
]}

for (const method of ['start','place','paint']) {
  test(`glass discards a failed ${method} instance and preserves the escaping error`, () => {
    const failure = method === 'place' ? Error('host exception') : new WebAssembly.RuntimeError('trap')
    const calls = []
    let instances = 0
    const methods = ['start','place','paint']
    class Instance {
      constructor() {
        const id = ++instances
        this.exports = Object.fromEntries(methods.map(name => [name, () => {
          calls.push([id,name])
          if (id === 1 && name === method) throw failure
          return 0
        }]))
      }
    }
    const glassLayer = runInNewContext(`${source}\nglassLayer`, {
      WebAssembly:{Module:class {},Instance}, atob:()=>'',
      document:{createElement:()=>({setAttribute(){},remove(){}})},
    })
    const layer = glassLayer({prepend(){}})
    assert.throws(()=>layer.draw(frame,8,8), error=>error===failure)
    layer.draw(frame,8,8)
    layer.draw(frame,8,8)
    layer.close()
    assert.deepEqual(calls, [
      ...methods.slice(0,methods.indexOf(method)+1).map(name=>[1,name]),
      ...methods.map(name=>[2,name]),
      ...methods.map(name=>[2,name]),
    ])
  })
}
