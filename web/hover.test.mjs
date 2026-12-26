import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {openWindow} from '../docs/assets/live/window.js'
import {EV} from '../docs/assets/live/abi.js'
import {runPage} from '../docs/assets/live/programs.js'

const read=name=>readFileSync(`docs/assets/live/${name}`)
const catalog=JSON.parse(read('catalog.json'))
const ui=Uint8Array.from(read('surface.wasm'))
const worker=new WebAssembly.Module(read('worker.wasm'))

for(const [slug,label,body] of [
  ['hovercard','Review draft','Review the draft'],
  ['tooltip','Total projects','Includes archived projects.'],
]){
  test(`Wasm / ${slug} tracks the entire reveal and supports tap`,async t=>{
    const {height,widgets}=catalog[slug]
    const w=await openWindow(ui,420,height,true)
    t.after(()=>w.close())
    const e=new WebAssembly.Instance(worker).exports
    e.__wasm_call_ctors?.()
    const widget=runPage(e,widgets[0],'mount','')
    w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
    let now=1,frame=w.step(now)
    const find=text=>frame.runs.find(r=>r.text.includes(text))
    const pointer=(kind,x,y)=>{frame=w.step(++now,kind,0,x*16,y*16)}
    const trigger=find(label)
    assert.ok(trigger)
    assert.ok(!find(body))
    const x=trigger.x+8,y=trigger.y+trigger.h/2
    pointer(EV.move,x,y)
    const details=find(body)
    assert.ok(details,'hover reveals details')
    for(const cy of [details.y-3,details.y+details.h/2]){
      pointer(EV.move,x,cy)
      assert.ok(find(body),'moving through gap and text keeps details visible')
      assert.equal(find(label).y,trigger.y)
    }
    if(slug==='hovercard'){
      const save=find('Save')
      assert.ok(save)
      for(const kind of [EV.move,EV.down,EV.up]) pointer(kind,save.x+save.w/2,save.y+save.h/2)
      assert.ok(find('Saved'),'nested button receives click')
    }
    pointer(EV.move,-1,-1)
    assert.ok(!find(body))
    for(const kind of [EV.down,EV.up]) pointer(kind,x,y)
    pointer(EV.move,-1,-1)
    assert.ok(find(body),'tap keeps panel open after pointer leaves')
    frame=w.step(++now,EV.key,0,27,0)
    assert.ok(!find(body),'Escape dismisses panel')
  })
}
