import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {openWindow} from '../../site-demo/window.js'
import {EV} from '../../site-demo/abi.js'

test('Meridian runs a profile action and retains the result across canvas navigation',async t=>{
  const read=name=>readFileSync(`site-demo/${name}`)
  const w=await openWindow(read('surface.wasm'),1080,790,true)
  t.after(()=>w.close())
  w.scene(read('workspace.json').toString(),false)
  let time=1,frame=w.step(time)
  const find=text=>frame.runs.find(run=>run.text===text)
  function click(text){
    const run=find(text)
    assert.ok(run,`Missing ${text}`)
    for(const kind of [EV.move,EV.down,EV.up,0]){
      frame=w.step(time+=32,kind,0,Math.round((run.x+run.w/2)*16),Math.round((run.y+run.h/2)*16))
    }
  }
  click('Settings')
  click('Profile')
  click('Confirm profile')
  const {request}=frame.snapshot
  assert.equal(request.id,'settings')
  assert.equal(request.widgets.length,4)
  async function run(request){
    const {instance:{exports:e}}=await WebAssembly.instantiate(read('worker.wasm'))
    e.__wasm_call_ctors?.()
    const bytes=Buffer.from(JSON.stringify(request))
    const input=e.blood_alloc(bytes.length,16),output=e.blood_alloc(524288,16)
    new Uint8Array(e.memory.buffer,input,bytes.length).set(bytes)
    const size=e.run_page(input,bytes.length,output,524288)
    const reply=Buffer.from(e.memory.buffer,output,size).toString()
    assert.ok(!reply.startsWith('!'),reply)
    w.scene('='+reply,false)
    frame=w.step(time+=32)
  }
  await run(request)
  assert.ok(find('●   Profile confirmed'))
  click('←  Canvas')
  click('+')
  assert.ok(find('125%'))
  click('Gallery')
  assert.ok(find('Components'))
  click('column')
  click('row')
  await run(frame.snapshot.request)
  assert.ok(find('Save'))
  click('State')
  assert.equal(frame.snapshot.galleryPart,'State')
  click('←  Canvas')
  assert.ok(find('125%'))
  click('Gallery')
  assert.ok(find('Save'))
  frame=w.step(time+=32,EV.key,0,27,0)
  assert.ok(find('125%'))
  click('Settings')
  assert.ok(find('●   Profile confirmed'))
  click('←  Canvas')
  click('Component kit  →')
  click('←  Canvas')
  assert.ok(find('Relationships'))
})
