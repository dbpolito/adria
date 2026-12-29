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

async function hoverScene(t,detail){
  const w=await openWindow(ui,420,320,true)
  t.after(()=>w.close())
  const widget={id:'demo',title:'Hover',position:[0,0,0],state:{count:0},preview:{text:'Hover'},detail}
  w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
  let now=1,frame=w.step(now)
  const find=text=>frame.runs.find(r=>r.text===text)
  const point=(x,y,kind=EV.move)=>frame=w.step(++now,kind,0,x*16,y*16)
  return {find,point}
}

test('Wasm / onHover floats above siblings and leaves button clicks intact',async t=>{
  const {find,point}=await hoverScene(t,{column:[
    {button:'Open',onClick:{increment:'count'},onHover:{popover:[{text:'Preview'}],height:72}},
    {text:'Below'}
  ]})
  const y=find('Below').y
  point(70,30)
  assert.ok(find('Preview'))
  assert.equal(find('Below').y,y)
  point(70,30,EV.down)
  assert.equal(point(70,30,EV.up).snapshot.state.count,1)
  point(5,5)
  assert.ok(!find('Preview'))
})

test('Wasm / dialog footer previews survive icon decoration',async t=>{
  for(const icon of ['','lucide:check']){
    const {find,point}=await hoverScene(t,{dialog:[{text:'Draft'}],label:'Edit',height:100,
      primary:{button:'Save',icon,onClick:{increment:'count'},onHover:{popover:[{text:'Save this draft'}],height:54}}})
    point(70,30,EV.down)
    const frame=point(70,30,EV.up)
    const [x,y,width,height]=frame.controls.find(c=>c.name==='Save').rect
    point(x+width/2,y+height/2)
    assert.ok(find('Save this draft'))
  }
})
test('Wasm / onHover actions run once per pointer entry',async t=>{
  const {point}=await hoverScene(t,{text:'Visits: {count}',onHover:{increment:'count'}})
  assert.equal(point(20,22).snapshot.state.count,1)
  assert.equal(point(30,22).snapshot.state.count,1)
  point(5,5)
  assert.equal(point(30,22).snapshot.state.count,2)
})

test('Wasm / a scripted hover stays latched through the page refresh',async t=>{
  const w=await openWindow(ui,420,320,true)
  t.after(()=>w.close())
  const e=new WebAssembly.Instance(worker).exports
  e.__wasm_call_ctors?.()
  const program=`export default function Visits({ui,state}){
    return ui.text("Visits: "+state.count).onHover(()=>state.count++).key("visits")
  }`
  let page=runPage(e,{id:'visits',title:'Visits',position:[0,0,0],preview:{text:'Visits'},program,state:{count:0}},'mount','')
  const load=()=>w.scene(JSON.stringify({title:'Preview',widgets:[page]}),false)
  load()
  w.step(1)
  const move=(time,x)=>w.step(time,EV.move,0,x*16,22*16)
  const first=move(2,24).snapshot
  assert.equal(first.action,'onHover:visits')
  page=runPage(e,{...page,state:first.state},first.action,'')
  load()
  assert.equal(w.step(3).snapshot.state.count,1)
  assert.ok(!move(4,32).snapshot.action)
  move(5,2)
  assert.equal(move(6,32).snapshot.action,'onHover:visits')
})

test('Wasm / a badge can pin its hover popover by clicking the trigger',async t=>{
  const {find,point}=await hoverScene(t,catalog.badge.widgets[0].detail)
  const badge=find('Beta')
  const x=badge.x+4,y=badge.y+5
  point(x,y)
  assert.ok(find('Early access'))
  point(x,y,EV.down)
  point(x,y,EV.up)
  point(2,2)
  assert.ok(find('Early access'))
  point(2,2,EV.down)
  point(2,2,EV.up)
  assert.ok(!find('Early access'))
})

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
