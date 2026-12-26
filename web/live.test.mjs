import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {openWindow} from '../docs/assets/live/window.js'
import {EV,EDIT_OP} from '../docs/assets/live/abi.js'
import {runPage} from '../docs/assets/live/programs.js'
import {entries} from '../scripts/catalog.mjs'
import {gallerySource} from '../scripts/large-page.mjs'

const read=name=>readFileSync(`docs/assets/live/${name}`)
const ui=Uint8Array.from(read('surface.wasm'))
const script=new WebAssembly.Module(read('worker.wasm'))
const catalog=JSON.parse(read('catalog.json'))
const nativeExamples=JSON.parse(readFileSync('examples/gallery-sources.json'))
const showcase=readFileSync('examples/showcase.js','utf8')
const galleryState=JSON.parse(readFileSync('examples/showcase.state.json'))
const run=(widget,action='mount',field='')=>{
  const e=new WebAssembly.Instance(script).exports
  e.__wasm_call_ctors?.()
  return runPage(e,widget,action,field)
}
test('both browser modules have zero imports',()=>{
  for(const mod of [new WebAssembly.Module(ui),script])
    assert.deepEqual(WebAssembly.Module.imports(mod),[])
})
test('fluent page metadata and helper compositions survive the Wasm boundary',()=>{
  const program=`export default function Overview({ui,state}){
    return ui.page()
      .title("Overview").color("mint").wide(true)
      .compact(ui.text(state.total))
      .preview(ui.kpi(state.total).label("Total"))
      .detail(ui.dashboard(
        [ui.kpi(state.total).label("Total")],
        ui.button("Add").onClick(()=>state.total++).key("add")
      ))
  }`
  const page=run({id:'overview',state:{total:2},program})
  assert.equal(page.title,'Overview')
  assert.equal(page.color,'mint')
  assert.equal(page.wide,true)
  assert.deepEqual(page.preview,{kpi:'2',label:'Total'})
  assert.deepEqual(page.detail.column[0].row,[page.preview])
  const updated=run(page,'onClick:add')
  assert.deepEqual(updated.compact,{text:'3'})
  assert.equal(updated.preview.kpi,'3')
  assert.deepEqual(updated.detail.column[0].row,[updated.preview])
  const legacy='export default function Old({ui}){return ui.text("Title",{size:"title"})}'
  assert.throws(()=>run({id:'old',state:{},program:legacy}))
})
test('Wasm keeps the first mount’s initialState across callbacks and Reset',async t=>{
  const program=`export default function Counter({ui,state,initialState}){
    return ui.column(
      ui.text(state.count),
      ui.button("Add").key("add").onClick(()=>state.count++),
      ui.button("Reset").key("reset").onClick(()=>state.count=initialState.count)
    )
  }`
  const page=run({id:'counter',title:'Counter',position:[0,0,0],preview:{text:'Count'},state:{count:7},program})
  assert.deepEqual(page.initialState,{count:7})
  assert.notEqual(page.initialState,page.state)
  const updated=run(page,'onClick:add')
  assert.deepEqual(updated.state,{count:8})
  assert.deepEqual(updated.initialState,{count:7})
  const w=await openWindow(ui,420,300,true)
  t.after(()=>w.close())
  w.scene(JSON.stringify({title:'Counter',widgets:[updated]}),false)
  const {state}=w.step(1).snapshot
  assert.deepEqual(state,{count:8})
  const reset=run({...updated,state},'onClick:reset')
  assert.deepEqual(reset.state,{count:7})
  assert.deepEqual(reset.initialState,{count:7})
  assert.equal(reset.detail.column[0].text,'7')
})
test('Wasm scene loading and page mounting agree on persisted state',async t=>{
  const initialState={prefs:{enabled:true,count:8,label:'All',page:1},rows:['old'],query:'',used:64}
  const state={prefs:{enabled:false,count:0,label:'',saved:true},rows:[],query:42,extra:'ok'}
  const merged={prefs:{enabled:false,count:0,label:'',page:1,saved:true},rows:[],query:'',used:64,extra:'ok'}
  const widget={
    id:'restore',position:[0,0,0],title:'Restore',preview:{text:'Saved'},detail:{slider:'used'},
    program:`export default function Restore({ui,state}) {
      return ui.column(ui.slider("used"),ui.text(state.prefs.page))
    }`,
    initialState,state
  }
  const w=await openWindow(ui,420,300,true)
  t.after(()=>w.close())
  w.scene(JSON.stringify({title:'Workspace',widgets:[widget]}),false)
  assert.deepEqual(w.step(1).snapshot.state,merged)
  const mounted=run(widget)
  assert.deepEqual(mounted.state,merged)
  assert.deepEqual(mounted.initialState,initialState)
  assert.equal(mounted.detail.column[1].text,'1')
})
test('fluent controls render in Blood and dispatch submit, click and reset',async t=>{
  const program=readFileSync('examples/fluent.js','utf8')
  const state=JSON.parse(readFileSync('examples/fluent.state.json'))
  assert.deepEqual(state,{name:'',greeting:'Hello!'})
  let page=run({id:'greeting',title:'Greeting',position:[0,0,0],state,preview:{text:'Greeting'},program})
  assert.deepEqual(page.state,state)
  const [title,input,actions]=page.detail.column
  assert.equal(title.size,'title')
  assert.equal(page.detail.gap,12)
  assert.equal(actions.gap,8)
  assert.equal(input.hint,'Your name')
  const w=await openWindow(ui,420,300,true)
  t.after(()=>w.close())
  w.scene(JSON.stringify({title:'Greeting',widgets:[page]}),false)
  const greet=w.step(1).runs.find(r=>r.text==='Greet')
  assert.ok(greet)
  const x=(greet.x+greet.w/2)*16,y=(greet.y+greet.h/2)*16
  w.step(2,EV.down,0,x,y)
  const action=w.step(3,EV.up,0,x,y).snapshot.action
  assert.equal(action,actions.row[0].onClick.script)
  page=run(page,action)
  assert.equal(page.detail.column[0].text,'Hello, friend!')
  page.state.name='Ada'
  page=run(page,input.onSubmit.script)
  assert.equal(page.detail.column[0].text,'Hello, Ada!')
  page=run(page,actions.row[1].onClick.script)
  assert.deepEqual(page.state,{name:'',greeting:'Hello!'})
})
test('large page mounts, loads into the surface and handles a callback',async t=>{
  const w=await openWindow(ui,660,458,true)
  t.after(()=>w.close())
  const page=run({id:'gallery',title:'Gallery',position:[0,0,0],state:{count:0},preview:{text:'Gallery'},program:gallerySource()})
  assert.equal(page.detail.column.length,202)
  w.scene(JSON.stringify({title:'Gallery',widgets:[page]}),false)
  assert.equal(run(page,'onClick:next').detail.column[1].text,'1')
  assert.throws(()=>run({...page,program:page.program+'é'.repeat(40000)}),/131072 UTF-8 bytes/)
})
test('every documented program mounts and paints in the shared gallery',async t=>{
  const w=await openWindow(ui,660,458,true)
  t.after(()=>w.close())
  assert.equal(Object.keys(catalog).length,entries.length)
  for(const [exampleIndex,{key}] of entries.entries()){
    const initial=galleryState.exampleDefaults[key]
    const slug=key.toLowerCase()
    const {height,widgets:[page,...related]}=catalog[slug]
    assert.equal(page.program,read(`../pages/${slug}.js`).toString().trim(),slug)
    try {
      assert.doesNotMatch(page.program,/\?\?=/)
      assert.deepEqual(page.state,initial)
      const sidecar=`docs/assets/pages/${slug}.state.json`
      if(Object.keys(initial).length) assert.deepEqual(JSON.parse(readFileSync(sidecar)),initial)
      else assert.ok(!existsSync(sidecar))
      const widget=run({...page,detail:undefined})
      assert.deepEqual(widget.detail,page.detail,`${key}: compiled snapshot`)
      const gallery=run({
        id:'showcase',program:showcase,initialState:galleryState,
        state:{component:key,exampleIndex,...initial}
      })
      const sample=gallery.detail.column.find(node=>node.key===`example-${key}`)
      assert.deepEqual(sample.card,[widget.detail],`${key}: native gallery sample`)
      assert.deepEqual(widget.state,initial)
      assert.deepEqual(widget.initialState,initial)
      assert.equal(nativeExamples[key].source,page.program)
      assert.deepEqual(nativeExamples[key].fields.toSorted(),Object.keys(widget.state).toSorted())
      for(const [width,light] of [[660,false],[420,true]]){
        w.scene(JSON.stringify({title:'Preview',widgets:[widget,...related]}),light)
        const frame=w.step(performance.now(),EV.resize,0,width*16,height*16)
        assert.deepEqual(frame.snapshot.state,widget.state)
        assert.ok(frame.count>1 || frame.runs.length || frame.strokeCount || frame.controls.length || slug==='space','empty frame')
      }
    } catch(error){throw Error(`${slug}: ${error.message}`,{cause:error})}
  }
})
for(const slug of ['dropdown','buttongroup','checkbox','radio','select','popover']){
  test(`Wasm / ${slug} responds to pointer input`,async t=>{
    const w=await openWindow(ui,420,catalog[slug].height,true)
    t.after(()=>w.close())
    const widget=run(catalog[slug].widgets[0])
    w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
    let now=1
    let frame=w.step(now)
    const click=label=>{
      const text=frame.runs.find(r=>r.text.includes(label))
      assert.ok(text,`Missing ${label}: ${frame.runs.map(r=>r.text).join(', ')}`)
      const x=(text.x+text.w/2)*16,y=(text.y+text.h/2)*16
      w.step(++now,EV.down,0,x,y)
      frame=w.step(++now,EV.up,0,x,y)
    }
    if(slug==='checkbox'){
      click('Send updates')
      assert.equal(frame.snapshot.state.value,0)
    } else if(slug==='popover'){
      click('Report options')
      assert.ok(frame.runs.some(r=>r.text==='Rename report'))
      assert.ok(frame.controls.some(c=>c.value==='December sales'))
      click('Save')
      assert.ok(frame.runs.some(r=>r.text==='Saved'))
      assert.ok(!frame.runs.some(r=>r.text==='Rename report'))
    } else if(slug==='select'){
      click('Engineering')
      assert.ok(frame.runs.some(r=>r.text==='Product'))
      assert.ok(frame.runs.some(r=>r.text==='Insights'))
      click('Research')
      assert.equal(frame.snapshot.state.team,2)
      assert.equal(frame.snapshot.action,'mount')
      assert.ok(!frame.runs.some(r=>r.text==='Insights'))
    } else if(slug==='radio'){
      click('Research')
      assert.equal(frame.snapshot.state.team,2)
    } else {
      if(slug==='buttongroup'){
        click('Preview')
        assert.ok(frame.runs.some(r=>r.text==='Preview opened'))
      }
      click(slug==='dropdown'?'Draft actions':'More')
      click('Archive')
      assert.ok(frame.runs.some(r=>r.text==='Draft archived'))
      assert.ok(!frame.runs.some(r=>r.text==='Duplicate'))
    }
  })
}
test('Wasm / spinner repaints without input and rests with reduced motion',async t=>{
  const widget=run(catalog.spinner.widgets[0])
  for(const reduced of [false,true]){
    const w=await openWindow(ui,360,144,reduced)
    t.after(()=>w.close())
    w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
    const angle=ms=>{
      const frame=w.step(ms)
      assert.equal(frame.wakeup.kind,reduced?'idle':'now')
      assert.equal(frame.strokeCount,1)
      // The arc's control vector is [centerX, centerY, start, end].
      return new DataView(frame.strokes.buffer,frame.strokes.byteOffset).getFloat32(8,true)
    }
    const start=angle(1)
    assert.ok(Math.abs(angle(251)-start-(reduced?0:Math.PI/2))<0.001)
    w.scene(JSON.stringify({title:'Preview',widgets:[{...widget,detail:{text:'Done'}}]}),false)
    assert.equal(w.step(501).wakeup.kind,'idle')
  }
})
test('Wasm / date picker browses, cancels and commits a full date',async t=>{
  const w=await openWindow(ui,360,390,true)
  t.after(()=>w.close())
  const widget=run(catalog.datepicker.widgets[0])
  w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
  let frame=w.step(1)
  let now=1
  const click=text=>{
    const run=frame.runs.find(r=>r.text===text)
    assert.ok(run,`missing ${text}`)
    const x=(run.x+run.w/2)*16,y=(run.y+run.h/2)*16
    w.step(++now,EV.down,0,x,y)
    frame=w.step(++now,EV.up,0,x,y)
  }
  click('December 15, 2026')
  click('›')
  assert.ok(frame.runs.some(r=>r.text==='January 2027'))
  assert.equal(frame.snapshot.state.due,'2026-12-15')
  click('×')
  click('December 15, 2026')
  click('»')
  click('›')
  click('›')
  assert.ok(frame.runs.some(r=>r.text==='February 2028'))
  click('29')
  assert.equal(frame.snapshot.state.due,'2028-02-29')
  assert.equal(frame.snapshot.action,'mount')
  assert.ok(frame.runs.some(r=>r.text==='Selected: 2028-02-29'))
})
test('Wasm / drawer slides from the right, respects reduced motion and saves a draft',async t=>{
  for(const [width,reduced] of [[800,false],[360,true]]){
    const w=await openWindow(ui,width,364,reduced)
    t.after(()=>w.close())
    const widget=run(catalog.drawer.widgets[0])
    w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),reduced)
    w.step(1)
    const pointer=(time,kind,x,y)=>w.step(time,kind,0,x*16,y*16)
    pointer(20,EV.down,100,30)
    pointer(30,EV.up,100,30)
    const field=frame=>frame.controls.find(c=>c.value==='Meridian')
    const early=field(w.step(90))
    const frame=w.step(1200)
    const input=field(frame)
    assert.ok(input && early)
    assert.ok(Math.abs(input.rect[0]-(Math.max(32,width-390)+20))<3)
    if(reduced) assert.equal(early.rect[0],input.rect[0])
    else assert.ok(early.rect[0]>input.rect[0]+10)
    const [x,y,b,h]=frame.controls.find(c=>c.name==='Save').rect
    assert.ok(y>290 && x+b<=width)
    pointer(1202,EV.down,input.rect[0]+15,input.rect[1]+15)
    pointer(1205,EV.up,input.rect[0]+15,input.rect[1]+15)
    assert.ok(w.edit(1210,input.id,EDIT_OP.paste,0,8,'Atlas'))
    pointer(1220,EV.down,x+b/2,y+h/2)
    const saved=pointer(1230,EV.up,x+b/2,y+h/2)
    assert.equal(saved.snapshot.state.project,'Atlas')
    assert.ok(!saved.controls.some(c=>c.name==='×'))
  }
})
for(const key of ['button','slider','chart','table','kanban','console','link','dialog','input','video']){
  test(`Wasm / ${key}`,async t=>{
    const w=await openWindow(ui,660,458,true)
    t.after(()=>w.close())
    const initial=catalog[key].widgets[0]
    const widget=run(initial)
    const load=(widget,light=false)=>w.scene(JSON.stringify({title:'Preview',widgets:[widget,...catalog[key].widgets.slice(1)]}),light)
    const input=(kind=0,x=0,y=0)=>w.step(performance.now(),kind,0,x*16,y*16)
    load(widget)
    assert.deepEqual(input().snapshot.state,widget.state)
    if(key==='input'){
      input(EV.down,100,30)
      const field=input(EV.up,100,30).controls[0]
      assert.ok(w.edit(performance.now(),field.id,EDIT_OP.paste,0,0,'Pine'))
      const filtered=input()
      assert.equal(filtered.snapshot.state.query,'Pine')
      assert.ok(filtered.runs.some(r=>r.text==='Oslo'))
      assert.ok(!filtered.runs.some(r=>r.text==='Lima'))
    }
    if(['video','link','dialog'].includes(key)){
      input(EV.down,100,30)
      const frame=input(EV.up,100,30)
      if(key==='link') assert.ok(frame.runs.some(r=>r.text==='$420'))
      if(key==='dialog'){
        const control=(frame,name)=>frame.controls.find(c=>c.name===name)
        const click=(frame,name)=>{
          const [x,y,width,height]=control(frame,name).rect
          input(EV.down,x+width/2,y+height/2)
          return input(EV.up,x+width/2,y+height/2)
        }
        const [x,y]=control(frame,'Submit').rect
        assert.ok(x>control(frame,'Cancel').rect[0] && x>330)
        assert.ok(y>control(frame,'×').rect[1])
        for(const name of ['×','Cancel','Submit']){
          const result=click(input(),name)
          assert.ok(!control(result,'×'))
          assert.equal(result.runs.some(r=>r.text==='Draft submitted'),name==='Submit')
          if(name!=='Submit'){
            input(EV.down,100,30)
            input(EV.up,100,30)
          }
        }
      }
      if(key==='video'){
        assert.equal(frame.snapshot.panel,'video')
        assert.equal(frame.snapshot.binding,'value')
        assert.equal(input().snapshot.panel,undefined)
      }
    }
    if(key==='button'){
      assert.deepEqual(widget.state,{clicks:0})
      input(EV.down,100,30)
      const {action}=input(EV.up,100,30).snapshot
      assert.equal(action,'onClick:count')
      load(run(widget,action))
      assert.equal(input().runs[0].text,'Clicks: 1')
      const edited=run({...initial,state:{clicks:10}})
      assert.equal(edited.detail.button,'Clicks: 10')
      assert.equal(run(edited,action).state.clicks,11)
      assert.equal(run(initial).detail.button,'Clicks: 0')
      assert.throws(()=>run({...widget,program:'export default function Bad(){while(true){}}'}))
    }
    if(key==='console'){
      assert.equal(run(widget,'query','result').state.result,'42')
    }
    if(key==='slider'){
      input(EV.down,120,32)
      input(EV.move,500,32)
      assert.equal(input(EV.up,500,32).snapshot.state.value,78)
      const edited=run({...initial,program:widget.program.replace('.step(1)','.step(20)')})
      assert.equal(edited.detail.step,20)
      load(edited)
      input(EV.down,500,32)
      assert.equal(input(EV.up,500,32).snapshot.state.value,80)
    }
    if(key==='chart'){
      const frame=input(EV.move,360,50)
      assert.ok(frame.strokeCount>5)
      assert.equal(frame.snapshot.state.sample,4)
      assert.match(frame.runs[0].text,/Visitors\s+16/)
    }
    if(key==='table'){
      input(EV.down,360,30)
      assert.equal(input(EV.up,360,30).snapshot.state.sort,3)
      input(EV.down,120,75)
      // Revenue ascending puts Lotus ($120), original record 3, first.
      assert.equal(input(EV.up,120,75).snapshot.state.row,3)
    }
    if(key==='kanban'){
      input(EV.down,80,85)
      input(EV.move,520,85)
      const drop=(x,y)=>{
        const {state,action}=input(EV.up,x,y).snapshot
        assert.equal(action,'mount')
        load(run({...widget,state},action))
        return input().snapshot.state.tasks
      }
      const tasks=drop(520,85)
      assert.deepEqual(tasks.map(t=>t.id),['csv','keys','billing'])
      assert.equal(tasks[1].column,'done')
      assert.equal(tasks[1].description,'Add shortcuts')
      // Move into the newly empty Backlog, then reorder Done.
      input(EV.down,300,85)
      input(EV.move,80,110)
      assert.equal(drop(80,110)[0].column,'todo')
      input(EV.down,520,85)
      input(EV.move,520,226)
      assert.deepEqual(drop(520,226).map(t=>t.id),['csv','billing','keys'])
    }
    load(widget,true)
    const frame=input(EV.resize,420,458)
    assert.deepEqual(frame.snapshot.state,widget.state)
    assert.ok(frame.count>0)
    assert.throws(()=>w.scene('{}',false))
    assert.deepEqual(input().snapshot.state,widget.state)
  })
}
