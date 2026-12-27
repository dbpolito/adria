import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {openWindow} from '../../site-demo/window.js'
import {EV} from '../../site-demo/abi.js'
import {runRequest} from '../../site-demo/programs.js'

test('the shared canvas opens every example and retains edits across gallery navigation',async t=>{
  const read=name=>readFileSync(`site-demo/${name}`)
  const w=await openWindow(read('surface.wasm'),1080,790,true)
  t.after(()=>w.close())
  const scene=read('workspace.json').toString()
  const {workspace:{widgets}}=JSON.parse(scene)
  assert.equal(widgets.length,29)
  w.scene(scene,false)
  let time=1,frame=w.step(time)
  const find=text=>frame.runs.find(run=>run.text===text)
  function click(text){
    const run=find(text)
    assert.ok(run,`Missing ${text}`)
    for(const kind of [EV.move,EV.down,EV.up,0]){
      frame=w.step(time+=32,kind,0,Math.round((run.x+run.w/2)*16),Math.round((run.y+run.h/2)*16))
    }
  }
  const details={crm:'Companies',planner:'Product launch',insights:'Sales performance'}
  for(const {id,title} of widgets){
    click(title)
    assert.ok(find('←  Canvas'),`Failed to open ${title}`)
    if(details[id]) assert.ok(find(details[id]),`Missing detail for ${id}`)
    click('←  Canvas')
  }
  click('Accounts CRM')
  click('+  New account')
  await run(frame.snapshot.request)
  assert.ok(find('New account'))
  click('Accounts CRM')
  await run(frame.snapshot.request)
  assert.ok(find('+  New account'))
  click('+  New account')
  await run(frame.snapshot.request)
  frame=w.step(time+=32,EV.key,0,27,0)
  await run(frame.snapshot.request)
  assert.ok(find('+  New account'))
  click('←  Canvas')
  click('Settings')
  click('Profile')
  click('Confirm profile')
  const {request}=frame.snapshot
  assert.equal(request.id,'settings')
  assert.equal(request.widgets.length,widgets.length)
  async function run(request){
    const {instance:{exports:e}}=await WebAssembly.instantiate(read('worker.wasm'))
    e.__wasm_call_ctors?.()
    w.scene('='+runRequest(e,request),false)
    frame=w.step(time+=32)
  }
  await run(request)
  assert.ok(find('●   Profile confirmed'))
  click('←  Canvas')
  const zoom=()=>frame.runs.find(run=>/^\d+%$/.test(run.text)).text
  const initial=zoom()
  click('+')
  const enlarged=zoom()
  assert.notEqual(initial,enlarged)
  frame=w.step(time+=32,EV.resize,0,1080*16,790*16)
  assert.equal(zoom(),enlarged)
  frame=w.step(time+=32,EV.resize,0,1040*16,760*16)
  assert.equal(zoom(),enlarged)
  click('Gallery')
  assert.ok(find('Components'))
  click('column')
  click('row')
  await run(frame.snapshot.request)
  assert.ok(find('Save'))
  click('State')
  assert.equal(frame.snapshot.galleryPart,'State')
  click('←  Canvas')
  assert.ok(find(enlarged))
  click('Gallery')
  assert.ok(find('Save'))
  frame=w.step(time+=32,EV.key,0,27,0)
  assert.ok(find(enlarged))
  click('Settings')
  assert.ok(find('●   Profile confirmed'))
  click('←  Canvas')
  click('Component kit  →')
  click('←  Canvas')
  assert.equal(zoom(),enlarged)
  assert.ok(find('Accounts CRM'))
  for(let i=0;i<9;i++) click('+')
  assert.ok(parseInt(zoom())>280)
  frame=w.step(time+=32,EV.resize,0,390*16,844*16)
  assert.ok(parseInt(zoom())>280)
  click('Fit')
  for(const {title} of widgets) assert.ok(find(title),`Missing narrow preview: ${title}`)
})
