import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {openWindow} from '../../site-demo/window.js'
import {EV,EDIT_OP} from '../../site-demo/abi.js'
import {runRequest,previewDatabase} from '../../site-demo/programs.js'

for(const width of [390,1080]) test(`every gallery example renders in the workspace at ${width}px`,async t=>{
  const read=name=>readFileSync(`site-demo/${name}`)
  const scene=read('workspace.json').toString()
  const menu=JSON.parse(scene).showcase.widgets[0].detail.column[0].row[0]
  const names=menu.options.flatMap(group=>group.options)
  const w=await openWindow(read('surface.wasm'),width,790,true)
  t.after(()=>w.close())
  const {instance:{exports:e}}=await WebAssembly.instantiate(read('worker.wasm'))
  e.__wasm_call_ctors?.()
  const worker={...e,run_page:e.run_cached_page.bind(null,e.open_script_cache())}
  w.scene(scene,false)
  let time=1,frame=w.step(time)
  function click(name){
    const control=frame.controls.find(c=>c.name===name)
    assert.ok(control,`Missing ${name}`)
    const [x,y,width,height]=control.rect
    for(const kind of [EV.move,EV.down,EV.up,0]){
      frame=w.step(time+=32,kind,0,Math.round((x+width/2)*16),Math.round((y+height/2)*16))
    }
  }
  click('Gallery')
  for(const [index,name] of names.entries()){
    const visible=text=>frame.runs.some(run=>run.text===text)
    assert.ok(visible(`${index+1} / ${names.length}`),`Failed to display ${name}`)
    if(name==='grid') assert.ok(visible('Release notes'))
    if(name==='kanban') assert.ok(visible('Backlog'))
    click('Next component')
    w.scene('='+runRequest(worker,frame.snapshot.request),false)
    frame=w.step(time+=32)
  }
  assert.ok(frame.runs.some(run=>run.text===`1 / ${names.length}`))
})

test('the shared canvas opens every example and retains edits across gallery navigation',async t=>{
  const read=name=>readFileSync(`site-demo/${name}`)
  const w=await openWindow(read('surface.wasm'),1080,790,true)
  t.after(()=>w.close())
  const scene=read('workspace.json').toString()
  const {workspace:{widgets}}=JSON.parse(scene)
  assert.equal(widgets.length,31)
  assert.equal(widgets.find(w=>w.id==='gallery').group,'Getting started')
  const groups=['Finance','Getting started','Interface design','Operations','Productivity','Sales']
  assert.deepEqual([...new Set(widgets.map(w=>w.group))].sort(),groups)
  w.scene(scene,false)
  let time=1,frame=w.step(time)
  assert.ok(frame.surfaces.some(s=>s.slotId===0x80000003),'galaxy backdrop')
  assert.ok(frame.surfaces.filter(s=>s.visible && s.slotId>0x80000000 && (s.slotId&7)===1 && s.opacity>0).length>=widgets.length,
    'visible glass panels include the last canvas row')
  const find=text=>frame.runs.find(run=>run.text===text)
  function checkShowcase(width,height){
    assert.equal(frame.snapshot.halos.length,2+widgets.length+groups.length)
    for(const name of groups) assert.ok(find(name)?.y>=52,`Hidden group: ${name}`)
    for(const {title} of widgets){
      const [x,y,w,h]=frame.controls.find(c=>c.name===title).rect
      assert.ok(x>=0 && y>=52 && x+w<=width && y+h<=height && h>=39,`Clipped tile: ${title}`)
    }
  }
  checkShowcase(1080,790)
  function click(text){
    const rect=(frame.controls.find(c=>c.overlay && c.name===text) ?? frame.controls.find(c=>c.name===text))?.rect
    const run=rect ? {x:rect[0],y:rect[1],w:rect[2],h:rect[3]} : find(text)
    assert.ok(run,`Missing ${text}`)
    for(const kind of [EV.move,EV.down,EV.up,0]){
      frame=w.step(time+=32,kind,0,Math.round((run.x+run.w/2)*16),Math.round((run.y+run.h/2)*16))
    }
  }
  const details={crm:'Companies',planner:'Product launch',insights:'Sales performance'}
  for(const {id,title} of widgets){
    click(title)
    assert.ok(frame.controls.some(c=>c.name==='Return to canvas'),`Failed to open ${title}`)
    assert.ok(frame.surfaces.some(s=>s.slotId===0x80000003),`Missing galaxy on ${title}`)
    if(details[id]) assert.ok(find(details[id]),`Missing detail for ${id}`)
    click('Return to canvas')
  }
  click('Budget sheet')
  assert.equal(frame.snapshot.halos.length,2,'only sky glows remain inside an app')
  const cells=frame.controls.filter(c=>['Discipline','Hours','Rate ($)'].includes(c.name))
  assert.equal(cells.length,9)
  for(const cell of cells) assert.ok(frame.surfaces.some(s=>s.visible && (s.slotId&7)===4 &&
    s.rect.every((value,i)=>value===cell.rect[i])),`Missing glass for ${cell.name}`)
  click('Hours')
  assert.ok(w.edit(time+=32,frame.controls.find(c=>c.name==='Hours').id,EDIT_OP.paste,0,2,'13'))
  frame=w.step(time+=32)
  click('Recalculate')
  await run(frame.snapshot.request)
  assert.ok(find('$5,235'))
  click('Return to canvas')
  click('Accounts CRM')
  click('Inspect app')
  click('Database')
  assert.ok(find('companies'))
  assert.ok(find('Northwind'))
  assert.ok(find('6 rows'))
  click('contacts')
  assert.ok(find('email'))
  click('Preview')
  const crumb=name=>frame.runs.find(r=>r.y<52 && r.text===name)
  const account=crumb('Accounts CRM')
  assert.ok(account)
  const findRect=()=>frame.controls.find(c=>c.name==='Find app')?.rect
  const search=findRect()
  assert.ok(search)
  assert.ok(!frame.controls.some(c=>c.name==='Accounts CRM' && c.rect[1]<52))
  click('+  New account')
  assert.deepEqual(findRect(),search)
  assert.equal(await run(frame.snapshot.request),1,'first CRM action renders in one worker round trip')
  assert.deepEqual(findRect(),search)
  assert.ok(find('New account'))
  const ancestor=crumb('Accounts CRM')
  assert.deepEqual([ancestor.x,ancestor.y],[account.x,account.y])
  assert.ok(!frame.controls.some(c=>c.name==='New account' && c.rect[1]<52))
  click('Accounts CRM')
  await run(frame.snapshot.request)
  assert.ok(find('+  New account'))
  click('+  New account')
  await run(frame.snapshot.request)
  frame=w.step(time+=32,EV.key,0,27,0)
  await run(frame.snapshot.request)
  assert.ok(find('+  New account'))
  click('Return to canvas')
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
    return frame.snapshot.request ? 1+await run(frame.snapshot.request) : 1
  }
  await run(request)
  assert.ok(find('●   Profile confirmed'))
  click('Return to canvas')
  const zoom=()=>frame.controls.find(c=>c.rect[1]<52 && c.rect[3]<=32 && /^\d+%$/.test(c.name)).name
  const initial=zoom()
  click('Zoom in')
  const enlarged=zoom()
  assert.notEqual(initial,enlarged)
  click('Zoom out')
  assert.equal(zoom(),initial)
  click('Zoom in')
  assert.equal(zoom(),enlarged)
  frame=w.step(time+=32,EV.resize,0,1080*16,790*16)
  assert.equal(zoom(),enlarged)
  frame=w.step(time+=32,EV.resize,0,1040*16,760*16)
  assert.equal(zoom(),enlarged)
  assert.ok(!find('Component kit'))
  function findApp(name) {
    click('Find app')
    const search=frame.controls.find(c=>c.name==='Search title, ID or group…')
    assert.ok(w.edit(time+=32,search.id,EDIT_OP.paste,0,0,name))
    frame=w.step(time+=32)
    assert.ok(find(name))
    frame=w.step(time+=32,EV.key,0,13,0)
    frame=w.step(time+=500)
  }
  findApp('Gallery')
  assert.ok(find('Components'))
  assert.ok(frame.controls.some(c=>c.name==='Previous component'))
  assert.ok(frame.controls.some(c=>c.name==='Next component'))
  click('column')
  click('row')
  await run(frame.snapshot.request)
  assert.ok(find('Save'))
  click('State')
  assert.equal(frame.snapshot.galleryPart,'State')
  click('Return to canvas')
  assert.ok(find(enlarged))
  findApp('Gallery')
  assert.ok(find('Save'))
  frame=w.step(time+=32,EV.key,0,27,0)
  assert.ok(find(enlarged))
  click('Settings')
  assert.ok(find('●   Profile confirmed'))
  click('Return to canvas')
  findApp('Component kit')
  click('Return to canvas')
  assert.equal(zoom(),enlarged)
  assert.ok(find('Accounts CRM'))
  for(let i=0;i<9;i++) click('Zoom in')
  assert.ok(parseInt(zoom())>280)
  frame=w.step(time+=32,EV.resize,0,390*16,844*16)
  assert.ok(parseInt(zoom())>280)
  click(zoom())
  assert.ok(find('Fit to canvas') && find('Actual size'))
  assert.ok(!frame.controls.some(c=>c.overlay && ['Zoom in','Zoom out'].includes(c.name)))
  click('Actual size')
  assert.equal(zoom(),'100%')
  click(zoom())
  click('Fit to canvas')
  checkShowcase(390,844)
  for(const {title} of widgets) assert.ok(find(title),`Missing narrow preview: ${title}`)
  click('Settings')
  click('General')
  assert.ok(find('Display name'))
})

test('the showcase only requests camera frames while navigating and rejects writes in read plans',async t=>{
  const w=await openWindow(readFileSync('site-demo/surface.wasm'),1080,790,false)
  t.after(()=>w.close())
  const scene=JSON.parse(readFileSync('site-demo/workspace.json','utf8'))
  scene.readPlan.crm=[JSON.stringify({op:'delete',name:'companies'})]
  assert.throws(()=>w.scene(JSON.stringify(scene),false),/Invalid component or state/)
  delete scene.readPlan
  w.scene(JSON.stringify(scene),false)
  let time=1,frame=w.step(time)
  assert.ok(!frame.snapshot.moving)
  for(const name of ['Accounts CRM','Return to canvas']){
    const [x,y,width,height]=frame.controls.find(c=>c.name===name).rect
    for(const kind of [EV.move,EV.down,EV.up])
      frame=w.step(time+=16,kind,0,Math.round((x+width/2)*16),Math.round((y+height/2)*16))
    assert.ok(frame.snapshot.moving,name)
    for(let i=0;i<40 && frame.snapshot.moving;i++) frame=w.step(time+=16)
    assert.ok(!frame.snapshot.moving,name)
  }
  assert.ok(frame.controls.some(c=>c.name==='Accounts CRM'))
})

test('one theme button opens an anchored select on the canvas and in an app',async t=>{
  const w=await openWindow(readFileSync('site-demo/surface.wasm'),1080,790,true)
  t.after(()=>w.close())
  w.scene(readFileSync('site-demo/workspace.json','utf8'),false)
  let time=1,frame=w.step(time)
  const click=(x,y,width,height)=>{
    for(const kind of [EV.move,EV.down,EV.up,0])
      frame=w.step(time+=32,kind,0,Math.round((x+width/2)*16),Math.round((y+height/2)*16))
  }
  const text=name=>{
    const run=frame.runs.find(r=>r.text===name)
    assert.ok(run,`Missing ${name}`)
    click(run.x,run.y,run.w,run.h)
  }
  const choose=(current,next)=>{
    const buttons=frame.controls.filter(c=>c.name.startsWith('Change theme:'))
    assert.equal(buttons.length,1)
    assert.equal(buttons[0].name,`Change theme: ${current}`)
    click(...buttons[0].rect)
    for(const name of ['Dark','Light','Bloody']) assert.ok(frame.runs.some(r=>r.text===name))
    text(next)
  }
  choose('Dark','Bloody')
  assert.ok(frame.surfaces.some(s=>s.slotId===0x80000004))
  text('Settings')
  choose('Bloody','Light')
  assert.ok(frame.snapshot.light)
  assert.ok(frame.surfaces.some(s=>s.slotId===0x80000005))
  assert.ok(frame.surfaces.some(s=>s.visible && s.slotId>=0x80000008))
  frame=w.step(time+=32,EV.resize,0,390*16,844*16)
  choose('Light','Dark')
  click(...frame.controls.find(c=>c.name==='Return to canvas').rect)
  choose('Dark','Light')
  assert.ok(frame.snapshot.light)
  assert.ok(frame.surfaces.some(s=>s.slotId===0x80000005))
  assert.ok(frame.surfaces.some(s=>s.visible && s.slotId>=0x80000008 && (s.slotId&7)===1))
})

test('connected notifications keep their read state across workspace updates',async t=>{
  const w=await openWindow(readFileSync('site-demo/surface.wasm'),390,790,true)
  t.after(()=>w.close())
  const widgets=[{id:'Alpha',title:'Alpha',position:[0,0,0.5],preview:{text:'Alpha'},detail:{text:'Alpha'}}]
  const scene=':'+JSON.stringify({title:'Workspace',widgets})
  w.scene(scene,false)
  let time=1,frame=w.step(time)
  function click(name){
    const button=frame.controls.find(c=>c.name===name)
    assert.ok(button,`Missing ${name}: ${frame.controls.map(c=>c.name)}`)
    const [x,y,width,height]=button.rect
    for(const kind of [EV.move,EV.down,EV.up,0])
      frame=w.step(time+=32,kind,0,Math.round((x+width/2)*16),Math.round((y+height/2)*16))
  }
  w.scene('~Alpha: Saved',false)
  frame=w.step(time+=32)
  click('Notifications · Unread: 1')
  click('Mark read')
  click('Mark unread')
  click('Mark all read')
  for(const kind of [EV.move,EV.down,EV.up,0])
    frame=w.step(time+=32,kind,0,100*16,500*16)
  assert.ok(!frame.controls.some(c=>c.name==='Mark unread'))
  w.scene(scene,false)
  frame=w.step(time+=32)
  click('Notifications')
  assert.ok(frame.controls.some(c=>c.name==='Mark unread'))
})

test('group controls move a constellation together and detach its members',async t=>{
  const w=await openWindow(readFileSync('site-demo/surface.wasm'),1080,790,true)
  t.after(()=>w.close())
  const widgets=['Alpha','Beta','Gamma'].map((id,i)=>({
    id,title:id,position:[(i-1)*320,-100,0.5],preview:{text:id},detail:{text:id}
  }))
  w.scene(':'+JSON.stringify({title:'Workspace',widgets}),false)
  let time=1,frame=w.step(time)
  function gesture(label,dx=0,dy=0){
    const rect=frame.controls.find(c=>c.name===label)?.rect
    const run=rect ? {x:rect[0],y:rect[1],w:rect[2],h:rect[3]} : frame.runs.find(r=>r.text===label)
    assert.ok(run,`Missing ${label}: ${frame.runs.map(r=>r.text).join(' ')}`)
    const x=run.x+run.w/2,y=run.y+run.h/2
    for(const [kind,a,b] of [[EV.move,x,y],[EV.down,x,y],[EV.move,x+dx,y+dy],[EV.up,x+dx,y+dy],[0,0,0]]){
      frame=w.step(time+=32,kind,0,Math.round(a*16),Math.round(b*16))
      if(kind===EV.move && a===x) assert.equal(!!frame.snapshot.groupHandle,label==='Group 1')
    }
  }
  gesture('Canvas options')
  gesture('Group apps')
  gesture('Alpha')
  gesture('Beta')
  gesture('Group (2)')
  assert.deepEqual(frame.snapshot.layout.map(w=>w.group),['Group 1','Group 1',''])
  gesture('Group 1',40,70)
  assert.deepEqual(frame.snapshot.layout.map(w=>w.position),[[-280,-30,.5],[40,-30,.5],[320,-100,.5]])
  gesture('Alpha',15,20)
  assert.deepEqual(frame.snapshot.layout.map(w=>w.position),[[-265,-10,.5],[40,-30,.5],[320,-100,.5]])
  assert.deepEqual(frame.snapshot.layout.map(w=>w.group),['Group 1','Group 1',''])
  gesture('Canvas options')
  gesture('Group apps')
  gesture('Alpha')
  gesture('Ungroup')
  assert.deepEqual(frame.snapshot.layout.map(w=>w.group),['','',''])
  gesture('Alpha',20,0)
  assert.equal(frame.snapshot.layout[1].position[0],40)
  gesture('Canvas options')
  gesture('Arrange apps')
  gesture('Beta')
  gesture('Alpha')
  gesture('Column')
  const [alpha,beta]=frame.snapshot.layout
  assert.equal(alpha.position[0],beta.position[0])
  assert.ok(alpha.position[1]>beta.position[1])
  gesture('Beta')
  assert.equal(frame.snapshot.selected,'Beta')
})

const examples=()=>JSON.parse(readFileSync('site-demo/workspace.json')).workspace
const script=new WebAssembly.Module(readFileSync('site-demo/worker.wasm'))
const host=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('site-demo/surface.wasm'))).exports
host.__wasm_call_ctors?.()
const databases=new Map()
async function call(id,action,widgets){
  if(!databases.has(id)) databases.set(id,previewDatabase(host))
  const e=new WebAssembly.Instance(script).exports
  e.__wasm_call_ctors?.()
  const {reply,commit}=databases.get(id).evaluate(e,{id,action,widgets})
  commit()
  return JSON.parse(reply).patches
}

test("SDK handlers recompute the page and share only changed state",async()=>{
  const {widgets} = examples()
  const crm = widgets[0]
  crm.state.name = "A {new} account"
  const [patch,shared] = await call(crm.id,"onClick:add",widgets)
  assert.deepEqual(Object.keys(patch.state).sort(),["name"])
  assert.equal(patch.preview.column[1].text,"9 companies")
  assert.equal(patch.state.accounts,undefined)
  assert.deepEqual(shared,{update:"analytics",state:{customers:9}})
  assert.ok(JSON.stringify(patch.detail).includes("A ｛new｝ account"))
  assert.deepEqual(await call("analytics","mount",widgets),[{update:"analytics",state:{}}])
  widgets[2].state.tasks[0].column="done"
  const [board] = await call("projects","mount",widgets)
  assert.equal(board.preview.column[2].text,"3 completed")
  assert.ok(JSON.stringify(board.detail).includes("3 of 6"))
})

test("columns keep their tasks when renamed or moved and only empty columns can be removed",async()=>{
  const widgets=examples().widgets.filter(w=>w.id==="projects")
  const {state}=widgets[0]
  const click=async key=>{
    const [patch]=await call("projects","onClick:"+key,widgets)
    Object.assign(state,patch.state)
  }
  state.columnName="QA"
  await click("append")
  await click("left")
  assert.equal(state.column,2)
  const {id}=state.columns[2]
  await click("remove")
  assert.equal(state.columns.length,3)
  state.columnName="QA"
  await click("append")
  state.task="Review"
  state.description="Check typography"
  await click("create")
  state.columnName="Ready"
  await click("rename")
  await click("left")
  assert.deepEqual(state.columns[2],{id,name:"Ready"})
  assert.equal(state.tasks.at(-1).column,id)
  assert.equal(state.tasks.at(-1).description,"Check typography")
  await assert.rejects(click("remove"),/Move the tasks first/)
})
