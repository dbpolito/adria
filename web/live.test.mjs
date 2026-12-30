import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {splitPage} from '../scripts/page-source.mjs'
import {openWindow} from '../docs/assets/live/window.js'
import {EV,EDIT_OP,STROKE,STROKE_KIND,STRIDE} from '../docs/assets/live/abi.js'
import {runPage,runRequest,previewDatabase} from '../docs/assets/live/programs.js'
import {checkLedger,checkScene,checkWorker,fixtureWidget,scenarios,transaction} from '../scripts/behavior-fixtures.mjs'
import {entries} from '../scripts/catalog.mjs'
import {gallerySource} from '../scripts/large-page.mjs'

const read=name=>readFileSync(`docs/assets/live/${name}`)
const ui=Uint8Array.from(read('surface.wasm'))
const script=new WebAssembly.Module(read('worker.wasm'))
const host=new WebAssembly.Instance(new WebAssembly.Module(ui)).exports
host.__wasm_call_ctors?.()
const databases=new Map()
const rows=(widget,name)=>databases.get(widget.id).read({op:'get',name,where:{},limit:100,offset:0})
const catalog=JSON.parse(read('catalog.json'))
const recipes=JSON.parse(read('recipes.json'))
const nativeExamples=JSON.parse(readFileSync('examples/gallery-sources.json'))
const {program:showcase,defaults:galleryState}=splitPage(readFileSync('examples/showcase.js','utf8'))
const run=(widget,action='mount',field='')=>{
  const e=new WebAssembly.Instance(script).exports
  e.__wasm_call_ctors?.()
  if(!databases.has(widget.id)) databases.set(widget.id,previewDatabase(host))
  return runPage(e,widget,action,field,databases.get(widget.id))
}
test('standalone worker matches native callback and binding fixtures',()=>checkWorker(request=>{
  const e=new WebAssembly.Instance(script).exports
  e.__wasm_call_ctors?.()
  return runRequest(e,request)
}))

test('baseline SQLite preview rolls back and restores the committed snapshot',()=>{
  const {program,migration,schema,action,commit,id}=transaction
  // The preview receives linked files, while the service imports the migration from disk.
  const linked=program.replace('{\n',`{\n// @adria-page migrations/${migration} auto\n${schema}\n// @adria-main\n`)
  const widget=run(fixtureWidget({...transaction,program:linked}))
  checkLedger(widget,0)
  const snapshot=()=>structuredClone(databases.get(id).snapshot())
  const before=snapshot()
  assert.throws(()=>run(widget,action),/Ledger rejected/)
  assert.deepEqual(snapshot(),before)
  checkLedger(run(widget),0)
  const saved=run(widget,commit)
  checkLedger(saved,1)
  databases.set(id,previewDatabase(host,JSON.parse(JSON.stringify(snapshot()))))
  checkLedger(run(JSON.parse(JSON.stringify(saved))),1)
  assert.deepEqual(rows(saved,'entries'),[{id:1,name:'Ada'}])
})

test('preview checks mount writes independently of the worker SDK',()=>{
  const db=previewDatabase(host)
  const name='notes'
  const rows=[{id:1,title:'Saved'}]
  const widgets=[{id:'other',state:{notes:[]}},{id:'editor',state:{notes:rows}}]
  function evaluate(query,action='mount'){
    const replies=['@'+JSON.stringify(query),'{}']
    const worker={...host,run_page(input,length,output){
      const bytes=new TextEncoder().encode(replies.shift())
      new Uint8Array(host.memory.buffer,output,bytes.length).set(bytes)
      return bytes.length
    }}
    db.evaluate(worker,{id:'editor',widgets,action}).commit()
  }
  const columns={id:{type:'integer'},title:{type:'string'}}
  evaluate({op:'migrate',filename:'001_notes.js',steps:[{op:'create',name,columns,bound:true}]})
  evaluate({op:'sync',name,rows})
  const before=structuredClone(db.snapshot())
  const insert={op:'insert',name,fields:{title:'New'}}
  for(const query of [insert,{op:'sync',name,rows:[]}]){
    assert.throws(()=>evaluate(query),/Database/)
    assert.deepEqual(db.snapshot(),before)
  }
  evaluate(insert,'onClick:add')
  assert.deepEqual(db.read({op:'bound',name}),[...rows,{id:2,title:'New'}])
})

test('baseline scene snapshots preserve callback state through reload and navigation',async t=>{
  const w=await openWindow(ui,470,790,true)
  t.after(()=>w.close())
  let time=0
  for(const scenario of scenarios){
    const widget=run(fixtureWidget(scenario))
    const saved=run({...widget,state:{...widget.state,...scenario.edit}},scenario.action)
    const scene=JSON.stringify({title:'Test',widgets:[saved]})
    w.scene(scene,false)
    const frame=w.step(++time)
    assert.deepEqual(frame.snapshot.state,saved.state)
    const restored=run({...JSON.parse(scene).widgets[0],state:frame.snapshot.state})
    checkScene(restored,scenario,true)
    assert.deepEqual(restored.initialState,scenario.initial)
    if(scenario.back){
      const [x,y,b,h]=frame.controls.find(c=>c.name==='Return').rect
      const click=kind=>w.step(++time,kind,0,(x+b/2)*16,(y+h/2)*16)
      click(EV.down)
      const {action}=click(EV.up).snapshot
      assert.equal(action,scenario.back)
      checkScene(run(restored,action),scenario,false)
    }
  }
})

for(const width of [470,1080]) test(`baseline form validates, cancels and confirms at ${width}`,async t=>{
  const scenario=scenarios.find(s=>s.id==='entry')
  const widget=run(fixtureWidget(scenario))
  const w=await openWindow(ui,width,790,true)
  t.after(()=>w.close())
  w.scene(JSON.stringify({title:'Test',widgets:[widget]}),false)
  let time=0,frame=w.step(++time)
  function click(control){
    const [x,y,b,h]=control.rect
    for(const kind of [EV.down,EV.up]) frame=w.step(++time,kind,0,(x+b/2)*16,(y+h/2)*16)
  }
  const button=name=>click(frame.controls.find(c=>c.name===name))
  button('Save')
  assert.ok(frame.runs.some(r=>r.text==='Required: name'))
  assert.ok(!frame.snapshot.action)
  const input=frame.controls[0]
  click(input)
  assert.ok(w.edit(++time,input.id,EDIT_OP.paste,0,0,scenario.edit.name))
  frame=w.step(++time)
  button('Save')
  assert.ok(!frame.snapshot.action)
  button('Cancel')
  assert.deepEqual(frame.snapshot.state,{...scenario.initial,...scenario.edit})
  assert.ok(!frame.snapshot.action)
  button('Save')
  button('Confirm')
  assert.equal(frame.snapshot.action,scenario.action)
  checkScene(run({...widget,state:frame.snapshot.state},frame.snapshot.action),scenario,true)
})

test('both browser modules have zero imports',()=>{
  for(const mod of [new WebAssembly.Module(ui),script])
    assert.deepEqual(WebAssembly.Module.imports(mod),[])
})
test('connected single app edits, resizes and refreshes without workspace navigation',async t=>{
  const w=await openWindow(ui,390,790,true)
  t.after(()=>w.close())
  const scenario=scenarios.find(s=>s.id==='entry')
  const widget=run(fixtureWidget(scenario))
  const load=app=>w.scene(';'+JSON.stringify({title:'Workspace',widgets:[app]}),true)
  let time=0,frame
  function step(...args){
    frame=w.step(++time,...args)
    const {snapshot,controls}=frame
    assert.equal(snapshot.selected,widget.id)
    assert.equal(snapshot.light,true)
    assert.ok(snapshot.kit)
    for(const key of ['layout','state','request','canFindApps','findingApps','moving'])
      assert.equal(snapshot[key],undefined,key)
    assert.ok(!controls.some(c=>/Find app|Inspect app|Change theme|Notifications|Workspace/.test(c.name)))
  }
  function click(control){
    const [x,y,b,h]=control.rect
    for(const kind of [EV.down,EV.up]) step(kind,0,(x+b/2)*16,(y+h/2)*16)
  }
  load(widget)
  step()
  assert.deepEqual(frame.snapshot.bindings,scenario.initial)
  step(EV.key,1,112,0)
  step(EV.key,0,27,0)
  const input=frame.controls[0]
  click(input)
  assert.ok(w.edit(++time,input.id,EDIT_OP.paste,0,0,scenario.edit.name))
  step()
  step(EV.resize,0,1080*16,790*16)
  assert.deepEqual(frame.snapshot.bindings,{...scenario.initial,...scenario.edit})
  click(frame.controls.find(c=>c.name==='Save'))
  click(frame.controls.find(c=>c.name==='Confirm'))
  assert.equal(frame.snapshot.action,scenario.action)
  assert.equal(frame.snapshot.confirmed,true)
  const saved=run({...widget,state:frame.snapshot.bindings},frame.snapshot.action)
  load(saved)
  step()
  assert.equal(frame.snapshot.action,undefined)
  assert.deepEqual(frame.snapshot.bindings,saved.state)
  assert.ok(frame.runs.some(r=>r.text===scenario.delta.saved))
})

test('single-app scenes require exactly one widget and switch modes explicitly',async t=>{
  const w=await openWindow(ui,640,790,true)
  t.after(()=>w.close())
  const app={...catalog.attachment.widgets[0],position:[0,0,0.5]}
  const other={...app,id:'other',position:[650,0,0.5]}
  let time=0
  function load(prefix,widgets){
    w.scene(prefix+JSON.stringify({title:'Workspace',widgets}),false)
    return w.step(++time).snapshot
  }
  assert.equal(load(':',[app]).layout.length,1)
  assert.equal(load(';',[app]).selected,app.id)
  for(const widgets of [[],[app,other]]){
    assert.throws(()=>load(';',widgets),/Invalid component/)
    assert.equal(w.step(++time).snapshot.selected,app.id)
  }
  assert.equal(load(';',[other]).selected,other.id)
  assert.equal(load(':',[other]).layout.length,1)
})

test('connected attachments follow the app ID and discard cancelled or removed targets',async t=>{
  const w=await openWindow(ui,640,790,true)
  t.after(()=>w.close())
  const editor={...catalog.attachment.widgets[0],position:[0,0,0.5]}
  const other={...editor,id:'other',position:[650,0,0.5]}
  let time=0
  const step=(...args)=>w.step(++time,...args)
  function install(widgets){
    w.scene(':'+JSON.stringify({title:'Workspace',widgets}),false)
    return step()
  }
  function click(x,y){
    step(EV.down,0,x*16,y*16)
    return step(EV.up,0,x*16,y*16)
  }
  function choose(){
    time+=700
    const [x,y,b,h]=step().controls.find(c=>c.name.includes('attachment') || c.name==='invoice.pdf').rect
    assert.equal(click(x+b/2,y+h/2).snapshot.panel,'attachment')
  }
  install([editor])
  click(320,395)
  choose()
  install([other,editor])
  w.scene('+invoice.pdf',false)
  assert.equal(step().snapshot.bindings.value,'invoice.pdf')
  choose()
  w.scene('+',false)
  w.scene('+late.pdf',false)
  assert.equal(step().snapshot.bindings.value,'invoice.pdf')
  choose()
  install([other])
  install([editor])
  click(320,395)
  w.scene('+removed.pdf',false)
  assert.equal(step().snapshot.bindings.value,'')
  assert.throws(()=>w.scene('={"patches":[]}',false),/Invalid component/)
})

test('connected host uses Kit colors and metrics in both appearances',async t=>{
  const w=await openWindow(ui,420,620,true)
  t.after(()=>w.close())
  const widgets=[{id:'Alpha',title:'Alpha',position:[0,0,0.5],preview:{text:'Alpha'},detail:{text:'Alpha'}}]
  const scene=JSON.stringify({title:'Workspace',widgets})
  w.scene(scene,false)
  assert.equal(w.step(1).snapshot.kit,undefined)
  const themes=[]
  for(const light of [false,true]){
    const host=await openWindow(ui,420,620,true)
    t.after(()=>host.close())
    host.scene(':'+scene,light)
    const {kit}=host.step(1).snapshot
    assert.ok(parseFloat(kit.height)>0)
    assert.ok(parseFloat(kit['panel-radius'])>parseFloat(kit.radius))
    for(const variant of ['outline','primary','filled']){
      assert.match(kit[variant],/^rgb\(/)
      assert.notEqual(kit[variant],kit[variant+'-hover'])
      assert.notEqual(kit[variant],kit[variant+'-pressed'])
    }
    themes.push(kit)
  }
  for(const key of ['text','surface','accent','scrim','field','bubble','panel'])
    assert.notEqual(themes[0][key],themes[1][key],key)
})
test('Lucide paths render on controls and the icon button has an accessible action',async t=>{
  const w=await openWindow(ui,480,640,true)
  t.after(()=>w.close())
  const widget=run({...catalog.iconbutton.widgets[0],state:{query:''},initialState:{query:''},
    program:`export default function Icons({ui,state}){
      return ui.column(
        ui.button("Continue").icon("lucide:save").trailingIcon("lucide:arrow-right").onClick(()=>{}),
        ui.iconButton("lucide:bookmark").label("Bookmark").key("save").onClick(()=>state.query="saved"),
        ui.symbol("lucide:camera"),
        ui.input("query").icon("lucide:search"),
        ui.badge("Done").icon("lucide:circle-check")
      )
    }`})
  w.scene(JSON.stringify({title:'Icons',widgets:[widget]}),true)
  const frame=w.step(1)
  assert.ok(frame.strokeCount>15)
  assert.ok(frame.runs.some(r=>r.text==='Continue'))
  assert.ok(!frame.runs.some(r=>r.text.includes('lucide:')))
  const button=frame.controls.find(c=>c.name==='Bookmark')
  assert.ok(button,JSON.stringify(frame.controls.map(c=>c.name)))
  const [x,y,width,height]=button.rect
  const step=(time,event)=>w.step(time,event,0,Math.round((x+width/2)*16),Math.round((y+height/2)*16))
  step(2,EV.down)
  assert.equal(run(widget,step(3,EV.up).snapshot.action).state.query,'saved')
})
test('Copy all keeps the original code even when the preview splits a multibyte character',async t=>{
  const value='a'.repeat(2047)+'α\r\n{unbound}'
  for(const width of [390,1280]){
    const w=await openWindow(ui,width,480,true)
    t.after(()=>w.close())
    const widget={...catalog.code.widgets[0],detail:{code:value,copyable:true}}
    w.scene(JSON.stringify({title:"Export",widgets:[widget]}),false)
    const frame=w.step(1)
    const [x,y,bw,bh]=frame.controls.find(c=>c.name==="Copy all").rect
    const point=[0,(x+bw/2)*16,(y+bh/2)*16]
    w.step(2,EV.down,...point)
    assert.equal(w.step(3,EV.up,...point).snapshot.copySource,value)
  }
})
test('wrapped actions use natural widths, omit hidden items and change the selected card',async t=>{
  const program=`export default function Actions({ui,state}){
    return ui.card(ui.row(
      ui.button("Pin").key("pin").onClick(()=>state.selected=1),
      ui.button("Hidden").show("visible").onClick(()=>{}),
      ui.button("Open issue").onClick(()=>{}),
      ui.button("Subscribe to updates").onClick(()=>{})
    ).wrap().gap(8)).variant("plain").selected(state.selected===1)
  }`
  for(const width of [300,900]){
    const w=await openWindow(ui,width,360,true)
    t.after(()=>w.close())
    const state={selected:0,visible:0}
    const widget=run({...catalog.card.widgets[0],program,state,initialState:state})
    w.scene(JSON.stringify({title:"Actions",widgets:[widget]}),false)
    const controls=w.step(1).controls
    const rect=name=>controls.find(c=>c.name===name)?.rect
    const [x,y,bw,bh]=rect("Pin")
    assert.equal(rect("Hidden"),undefined)
    assert.ok(bw<90)
    assert.equal(rect("Open issue")[0],x+bw+8)
    assert.equal(rect("Subscribe to updates")[1]>y,width===300)
    w.step(2,EV.down,0,(x+bw/2)*16,(y+bh/2)*16)
    const action=w.step(3,EV.up,0,(x+bw/2)*16,(y+bh/2)*16).snapshot.action
    assert.equal(run(widget,action).detail.selected,true)
  }
})
test('toolbar preserves action identity in More and shows all actions on a desktop',async t=>{
  const program=`export default function Orders({ui,state}){
    return ui.pageHeader("Orders",{actions:[
      ui.button("Create").variant("primary").onClick(()=>state.count++),
      ui.button("Download transactions").key("download").onClick(()=>state.count=2),
      ui.button("Hidden").show("count").onClick(()=>{}),
      ui.button("Archive orders").key("archive").onClick(()=>state.count=3)
    ]})
  }`
  for(const width of [390,1280]){
    const w=await openWindow(ui,width,560,true)
    t.after(()=>w.close())
    const state={count:0}
    const widget=run({...catalog.card.widgets[0],program,state,initialState:state})
    w.scene(JSON.stringify({title:"Test",widgets:[widget]}),false)
    let now=0,frame=w.step(++now)
    const find=name=>frame.runs.find(r=>r.text===name)
    function click(name){
      const r=find(name)
      assert.ok(r,frame.runs.map(r=>r.text).join('/'))
      const point=[0,(r.x+r.w/2)*16,(r.y+r.h/2)*16]
      w.step(++now,EV.down,...point)
      frame=w.step(++now,EV.up,...point)
    }
    assert.ok(find("Create"))
    assert.equal(!!find("More"),width===390)
    if(width===390){
      assert.ok(!find("Archive orders"))
      click("More")
    }
    assert.ok(!find("Hidden"))
    click("Archive orders")
    assert.equal(frame.snapshot.action,"onClick:archive")
    assert.equal(run(widget,frame.snapshot.action).state.count,3)
  }
})
test('master detail drilldown has a local Back action and a fixed initial desktop rail',async t=>{
  for(const width of [390,1280]){
    const w=await openWindow(ui,width,560,true)
    t.after(()=>w.close())
    const state={ratio:0,pane:0}
    const program=`export default function Directory({ui,state}){
      return ui.masterDetail(ui.button("Open").onClick(()=>state.pane=1),
        ui.button("Edit").onClick(()=>{}),"ratio").sidebarWidth(280).mobile("pane")
    }`
    let widget=run({...catalog.card.widgets[0],program,state,initialState:state})
    let frame,now=0
    function load(){
      w.scene(JSON.stringify({title:"Test",widgets:[widget]}),false)
      frame=w.step(++now)
    }
    const rect=name=>frame.controls.find(c=>c.name.includes(name))?.rect
    function click(name){
      const [x,y,bw,bh]=rect(name)
      const point=[0,(x+bw/2)*16,(y+bh/2)*16]
      w.step(++now,EV.down,...point)
      frame=w.step(++now,EV.up,...point)
    }
    load()
    if(width===1280){
      assert.equal(rect("Open")[2],280)
      assert.equal(rect("Edit")[0]-rect("Open")[0],298)
    }else{
      assert.ok(!rect("Edit"))
      click("Open")
      widget=run(widget,frame.snapshot.action)
      load()
      assert.ok(rect("Edit") && !rect("Open"))
      click("Back")
      assert.equal(frame.snapshot.state.pane,0)
      assert.ok(!rect("Edit") && rect("Open"))
    }
  }
})
test('responsive row tracks keep actions reachable when panes stack',async t=>{
  const program=`export default function Pane({ui,state}){
    return ui.row(
      ui.column(ui.button("Rail").onClick(()=>state.selected=1)).fillHeight(460),
      ui.sticky(ui.text("Inspector"),ui.button("Body").onClick(()=>state.selected=2)).fillHeight(300)
    ).tracks([190,"1fr"]).gap(16).minWidth(300)
  }`
  for(const width of [390,1080]){
    const w=await openWindow(ui,width,660,true)
    t.after(()=>w.close())
    const state={selected:0}
    const widget=run({...catalog.card.widgets[0],program,state,initialState:state})
    w.scene(JSON.stringify({title:"Test",widgets:[widget]}),false)
    const controls=w.step(1).controls
    const [x,y,bw,bh]=controls.find(c=>c.name==="Body").rect
    const [left,top,rw]=controls.find(c=>c.name==="Rail").rect
    if(width===390){
      assert.equal(left,x)
      assert.ok(y-top>=216 && rw>300)
    }else{
      assert.equal(rw,190)
      assert.equal(x-left,206)
    }
    assert.ok(x+bw<=width)
    const click=(time,event)=>w.step(time,event,0,(x+bw/2)*16,(y+bh/2)*16)
    click(2,EV.down)
    assert.equal(run(widget,click(3,EV.up).snapshot.action).state.selected,2)
  }
})
test('resource forms create records at phone and desktop widths',async t=>{
  const program=`export default function Clients({ui,state}){
    return ui.container(ui.pageHeader("Directory",{description:"Manage contacts"}),
      ui.statGrid([["Clients",state.rows.length],["Regions",2]]),
      ui.resource("rows",{name:"draft"},{newId:()=>1}))
  }`
  for(const width of [360,1024]){
    const w=await openWindow(ui,width,850,true)
    t.after(()=>w.close())
    const state={rows:[],draft:"",mode:"",selected:0}
    let widget=run({...catalog.card.widgets[0],program,state,initialState:state})
    let time=1
    function activate(name){
      w.scene(JSON.stringify({title:'Clients',widgets:[widget]}),true)
      const frame=w.step(time++)
      const [x,y,bw,bh]=frame.controls.find(c=>c.name===name).rect
      assert.ok(x+bw<=width && y+bh<=850)
      const event=type=>w.step(time++,type,0,Math.round((x+bw/2)*16),Math.round((y+bh/2)*16))
      event(EV.down)
      widget=run(widget,event(EV.up).snapshot.action)
    }
    activate("Add")
    widget.state.draft="Ada"
    activate("Save")
    assert.deepEqual(widget.state.rows,[{id:1,name:"Ada"}])
  }
})
test('responsive form grids stack at phone width and toolbar actions stay compact',async t=>{
  const program=`export default function Bill({ui,state}){
    return ui.column(ui.toolbar(ui.badge("Invoice").icon("inbox"),ui.button("Refresh").key("refresh").onClick(()=>{
      state.total=ui.formatCents(ui.toCents(state.rate,state.hours))
    })),ui.formGrid(ui.input("rate").label("Rate"),ui.input("hours").label("Hours")))
  }`
  const state={rate:"19.98",hours:"1.5",total:""}
  const widget=run({...catalog.card.widgets[0],program,state,initialState:state})
  for(const width of [360,980]){
    const w=await openWindow(ui,width,580,true)
    t.after(()=>w.close())
    w.scene(JSON.stringify({title:'Bill',widgets:[widget]}),true)
    const frame=w.step(1)
    const top=name=>frame.runs.find(r=>r.text===name).y
    assert.equal(top("Rate")===top("Hours"),width===980)
    const [x,y,bw,bh]=frame.controls.find(c=>c.name==='Refresh').rect
    assert.ok(bw<130 && x>width/2)
    const click=(time,event)=>w.step(time,event,0,Math.round((x+bw/2)*16),Math.round((y+bh/2)*16))
    click(2,EV.down)
    assert.equal(run(widget,click(3,EV.up).snapshot.action).state.total,"$29.97")
  }
})
test('virtual component rows scroll under a fixed header and preserve row actions',async t=>{
  const w=await openWindow(ui,480,480,true)
  t.after(()=>w.close())
  const program=`export default function Inbox({ui,state}){
    return ui.virtualList(state.items,item=>ui.card(ui.text(item)).pad(8).key(item)
      .onClick(()=>state.chosen=item)).header(ui.text("Inbox")).height(160).itemHeight(56)
  }`
  const state={items:Array.from({length:30},(_,i)=>"Row"+i),chosen:""}
  const widget=run({...catalog.card.widgets[0],program,state,initialState:state})
  w.scene(JSON.stringify({title:'List',widgets:[widget]}),false)
  const before=w.step(1).runs.find(r=>r.text==='Inbox')
  w.step(2,EV.move,0,70*16,80*16)
  const after=w.step(3,EV.scroll,0,0,-64*16)
  assert.equal(after.runs.find(r=>r.text==='Inbox').y,before.y)
  assert.ok(!after.runs.some(r=>r.text==='Row0' || r.text==='Row29'))
  w.step(4,EV.down,0,70*16,80*16)
  assert.equal(w.step(5,EV.up,0,70*16,80*16).snapshot.action,'onClick:Row1')
})
test('notched wheel input eases inside a Kit scroll region and respects reduced motion',async t=>{
  const program=`export default function Rows({ui}){
    return ui.scroll(Array.from({length:32},(_,i)=>ui.text("Line "+i))).height(160)
  }`
  const widget=run({...catalog.card.widgets[0],program})
  for(const reduced of [false,true]){
    const w=await openWindow(ui,480,480,reduced)
    t.after(()=>w.close())
    w.scene(JSON.stringify({title:'Rows',widgets:[widget]}),false)
    const y=frame=>frame.runs.find(r=>r.text==='Line 3').y
    const start=y(w.step(1))
    w.step(2,EV.move,0,70*16,80*16)
    const first=y(w.step(3,EV.scroll,0x00800000,0,-64*16))
    // Blood anchors the easing curve on the first animation frame.
    assert.equal(y(w.step(19)),first)
    const middle=y(w.step(35))
    const end=y(w.step(600))
    assert.ok(Math.abs(start-end-64)<1)
    if(reduced) assert.equal(first,end)
    else assert.ok(first>middle && middle>end,JSON.stringify({first,middle,end}))
    // A page is the height of the nested region, not the 480px window.
    const offset=frame=>{
      const [a,b]=frame.runs.filter(r=>r.text.startsWith('Line '))
      return Number(a.text.slice(5))*(b.y-a.y)-a.y
    }
    const beforePage=offset(w.step(610))
    w.step(620,EV.scroll,0x01800000,0,-480*16)
    w.step(636)
    assert.ok(Math.abs(offset(w.step(1200))-beforePage-160)<1)
  }
})
test('horizontal panels keep their widths and allow clicks after scrolling',async t=>{
  const w=await openWindow(ui,480,420,true)
  t.after(()=>w.close())
  const program=`export default function Panels({ui,state}){
    return ui.scroll(
      ui.column(ui.text("First")).width(300),
      ui.column(ui.card(ui.text("Second")).key("choose").onClick(()=>state.chosen=1)).minWidth(260).maxWidth(320),
      ui.column(ui.text("Last")).width(300)
    ).key("panels").horizontal().height(200)
  }`
  const state={chosen:0}
  const widget=run({...catalog.card.widgets[0],program,state,initialState:state})
  w.scene(JSON.stringify({title:'Panels',widgets:[widget]}),false)
  const initial=w.step(1).runs.find(r=>r.text==='Second')
  w.step(2,EV.move,0,90*16,45*16)
  const visible=w.step(3,EV.scroll,0,-260*16,0).runs.find(r=>r.text==='Second')
  assert.ok(Math.abs(initial.x-visible.x-260)<1)
  w.step(4,EV.down,0,100*16,40*16)
  assert.equal(w.step(5,EV.up,0,100*16,40*16).snapshot.action,'onClick:choose')
})
test('virtual row clicks, grips and header drags use absolute positions',async t=>{
  const w=await openWindow(ui,640,600,true)
  t.after(()=>w.close())
  const program=`export default function Flow({ui,state}){
    return ui.scroll(state.order.map(id=>
      ui.sortable(state[id],row=>ui.card(ui.text(row.title))).virtual(["title"])
        .id(id).group("jobs").header(ui.text(id)).itemHeight(72).dragHandle()
        .onItemClick(item=>state.selected=item.id)
        .onMove(({source,from,target,to})=>ui.moveItem(state[source],from,state[target],to))
    )).key("flow").horizontal().width(280).fillHeight(300)
      .onColumnMove(({from,to})=>ui.moveItem(state.order,from,state.order,to))
  }`
  const state={order:["left","right"],left:Array.from({length:600},(_,id)=>({id,title:"Job"+id})),right:[],selected:-1}
  const widget=run({...catalog.kanban.widgets[0],program,state,initialState:state})
  w.scene(JSON.stringify({title:'Flow',widgets:[widget]}),false)
  let time=0
  const step=(kind,x,y)=>w.step(++time,kind,0,x*16,y*16)
  assert.ok(w.step(++time).runs.some(r=>r.text==="Job0"))
  step(EV.move,80,85)
  const last=w.step(++time,EV.scroll,0,0,-60000*16)
  assert.ok(last.runs.some(r=>r.text==="Job599"))
  const y=last.runs.find(r=>r.text==="Job599").y
  step(EV.down,80,y)
  const click=step(EV.up,80,y).snapshot.action
  assert.equal(click,"onItemClick:flow:0:599")
  assert.equal(run(widget,click).state.selected,599)
  const drag=(x,y)=>{
    w.scene(JSON.stringify({title:'Flow',widgets:[widget]}),false)
    w.step(++time)
    step(EV.down,x,y)
    step(EV.move,350,y)
    return step(EV.up,350,y).snapshot.action
  }
  assert.ok(!drag(80,85))
  assert.match(drag(24,85),/^onMove:flow:0:\d+:1:0$/)
  const action=drag(70,30)
  assert.equal(action,"onColumnMove:flow:0:1")
  assert.deepEqual(run(widget,action).state.order,["right","left"])
})

test('custom sortable cards scroll, open dialogs, and drop into empty columns',async t=>{
  const w=await openWindow(ui,640,600,true)
  t.after(()=>w.close())
  const program=`export default function Flow({ui,state}){
    return ui.scroll(["left","right"].map(id=>
      ui.sortable(state[id],item=>ui.card(ui.text(item)).key(item)
        .onClick(()=>ui.dialog(ui.text(item)).title("Details").secondary("Close")))
        .id(id).group("jobs").header(ui.text(id)).itemHeight(72)
        .onMove(({item,source,from,target,to})=>{
          state[source].splice(from,1)
          state[target].splice(to,0,item)
        })
    )).key("flow").horizontal().width(280).height(240)
  }`
  const state={left:Array.from({length:10},(_,i)=>"Job"+i),right:[]}
  const widget=run({...catalog.kanban.widgets[0],program,state,initialState:state})
  w.scene(JSON.stringify({title:'Flow',widgets:[widget]}),false)
  const frame=w.step(1)
  assert.ok(frame.runs.some(r=>r.text==="Job0") && !frame.runs.some(r=>r.text==="Job9"))
  const pointer=(t,kind,x)=>w.step(t,kind,0,x*16,85*16)
  pointer(2,EV.move,80)
  w.step(3,EV.scroll,0,0,-80*16)
  pointer(4,EV.down,80)
  const click=pointer(5,EV.up,80).snapshot.action
  assert.equal(click,'onClick:Job1')
  const e=new WebAssembly.Instance(script).exports
  e.__wasm_call_ctors?.()
  let panel
  runPage(e,widget,click,'',undefined,undefined,value=>panel=value)
  assert.equal(panel.dialog[0].text,'Job1')
  w.scene(JSON.stringify({title:'Flow',widgets:[widget]}),false)
  w.step(6)
  pointer(7,EV.down,80)
  pointer(8,EV.move,360)
  const action=pointer(9,EV.up,360).snapshot.action
  assert.equal(action,'onMove:flow:0:1:1:0')
  assert.deepEqual(run(widget,action).state.right,['Job1'])
})
test('Kanban wheel scroll stays in one column and clicks follow the scrolled cards',async t=>{
  const w=await openWindow(ui,640,720,true)
  t.after(()=>w.close())
  const columns=['Left','Right'].map(name=>({id:name,name}))
  const tasks=columns.flatMap(({id})=>Array.from({length:12},(_,j)=>({
    id:id+j,name:id+j,column:id
  })))
  const state={columns,tasks}
  const program=`export default function Tickets({ui}){
    return ui.kanban("tasks").bind("columns").key("board").onCardClick(()=>{})
  }`
  const widget=run({...catalog.kanban.widgets[0],program,state,initialState:state})
  w.scene(JSON.stringify({title:'Tickets',widgets:[widget]}),false)
  w.step(1)
  w.step(2,EV.move,0,80*16,85*16)
  const frame=w.step(3,EV.scroll,0,0,-2*92*16)
  const labels=frame.runs.map(r=>r.text)
  assert.ok(labels.includes('Left2') && labels.includes('Right0') && !labels.includes('Left0'),JSON.stringify(labels))
  w.step(4,EV.down,0,80*16,85*16)
  assert.equal(w.step(5,EV.up,0,80*16,85*16).snapshot.action,'onCardClick:board:2')
})
test('a Kanban move waits for confirmation and cancellation leaves the original board intact',async t=>{
  const w=await openWindow(ui,640,600,true)
  t.after(()=>w.close())
  const program=`export default function Tickets({ui,state}){
    return ui.kanban("tasks").bind("columns").key("board").confirmMove("Update issue?")
      .onCardMove(({task,toColumn})=>state.last=task.id+":"+toColumn)
  }`
  const widget=run({...catalog.kanban.widgets[0],program})
  w.scene(JSON.stringify({title:"Tickets",widgets:[widget]}),false)
  let time=0
  const step=(kind,x,y)=>w.step(++time,kind,0,x*16,y*16)
  w.step(++time)
  for(const choice of ["Cancel","Confirm"]){
    step(EV.down,80,85)
    step(EV.move,520,85)
    const pending=step(EV.up,520,85)
    assert.deepEqual(pending.snapshot.state.tasks,widget.state.tasks)
    assert.ok(!pending.snapshot.action)
    const [x,y,width,height]=pending.controls.find(c=>c.name===choice).rect
    step(EV.down,x+width/2,y+height/2)
    const {snapshot}=step(EV.up,x+width/2,y+height/2)
    assert.deepEqual(snapshot.state.tasks,widget.state.tasks)
    if(choice==="Cancel") assert.ok(!snapshot.action)
    else {
      assert.equal(snapshot.action,'onCardMove:board:0:0:2:0')
      assert.equal(run(widget,snapshot.action).state.last,'keys:done')
    }
  }
})
test('a Kanban click opens the chosen card in a temporary dialog',async t=>{
  const w=await openWindow(ui,640,480,true)
  t.after(()=>w.close())
  const program=`export default function Tickets({ui,literal}){
    return ui.kanban("tasks").bind("columns").key("board").onCardClick(task=>
      ui.dialog(ui.text(literal(task.description))).title(literal(task.name)).secondary("Close"))
  }`
  const widget=run({...catalog.kanban.widgets[0],program})
  const load=page=>w.scene(JSON.stringify({title:'Tickets',widgets:[page]}),false)
  load(widget)
  w.step(1)
  w.step(2,EV.down,0,80*16,85*16)
  const {action}=w.step(3,EV.up,0,80*16,85*16).snapshot
  assert.equal(action,'onCardClick:board:0')
  const e=new WebAssembly.Instance(script).exports
  e.__wasm_call_ctors?.()
  let dialog
  load(runPage(e,widget,action,'',undefined,undefined,value=>dialog=value))
  assert.equal(dialog.title,'Keyboard navigation')
  w.scene('!'+JSON.stringify(dialog),false)
  assert.ok(w.step(4).controls.some(c=>c.name==='Close'))
})
test('PsychoScript notifications render in the playground without persisting in the page',async t=>{
  const w=await openWindow(ui,480,420,true)
  t.after(()=>w.close())
  const program=`export default function Inbox({ui,notify}){
    return ui.button("Mark read").key("read").onClick(()=>notify("All caught up"))
  }`
  const widget=run({...catalog.button.widgets[0],program})
  const e=new WebAssembly.Instance(script).exports
  e.__wasm_call_ctors?.()
  let notification
  const page=runPage(e,widget,'onClick:read','',undefined,message=>notification=message)
  assert.equal(notification,'All caught up')
  assert.equal(page.notification,undefined)
  w.scene(JSON.stringify({scene:{title:'Inbox',widgets:[page]},notification}),false)
  assert.ok(w.step(1).runs.some(r=>r.text==='All caught up'))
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
test('Wasm / templates mount, validate and update records through the shared worker',async t=>{
  const w=await openWindow(ui,360,600,true)
  t.after(()=>w.close())
  let time=0
  const paint=widget=>{
    w.scene(JSON.stringify({title:'Recipe',widgets:[widget]}),false)
    return w.step(++time)
  }
  for(const {widgets:[widget]} of Object.values(recipes)){
    const page=run(widget)
    assert.deepEqual(page.detail,widget.detail)
    assert.ok(paint(page).controls.length)
  }
  let page=run(recipes.billing.widgets[0],'onClick:save')
  assert.equal(page.state.saved,0)
  assert.ok(paint(page).runs.some(r=>r.text==='This field is required.'))
  page=run({...page,state:{...page.state,email:'ada@example.org',amount:'-3.147'}},'onClick:save')
  assert.match(page.detail.column[4].error,/decimal/)
  page=run({...page,state:{...page.state,amount:'-3.14'}},'onClick:save')
  assert.equal(page.state.saved,1)
  assert.ok(paint(page).runs.some(r=>r.text.includes('Invoice saved')))
  page=run(recipes.directory.widgets[0])
  const click=(text,index=0,frame=paint(page))=>{
    const r=frame.runs.filter(r=>r.text===text)[index]
    assert.ok(r,text)
    const step=event=>w.step(++time,event,0,(r.x+r.w/2)*16,(r.y+r.h/2)*16)
    step(EV.down)
    const result=step(EV.up)
    if(text==='More') return result
    const {state,action}=result.snapshot
    assert.ok(action)
    page=run({...page,state},action)
  }
  click('Grace')
  assert.equal(page.state.row,2)
  click('Activate',0,click('More',1))
  assert.equal(rows(page,'people')[1].status,'Active')
  click('Edit',1)
  assert.equal(page.state.draft,'Grace')
  page.state.draft='Hopper'
  click('Save')
  assert.equal(rows(page,'people')[1].name,'Hopper')
  page.state.checked='2,3'
  page=run(page)
  click('Activate checked')
  assert.equal(page.state.checked,'')
  assert.equal(rows(page,'people')[2].status,'Active')
  page=run(recipes.onboarding.widgets[0])
  click('Next')
  assert.equal(page.state.step,0)
  page.state.name='Studio'
  click('Next')
  assert.equal(page.state.step,1)
  page.state.tag='Research'
  click('Add')
  assert.ok(page.state.tags.includes('Research'))
  click('Next')
  click('Finish')
  assert.equal(page.state.route,'setup.ready')
  assert.ok(paint(page).runs.some(r=>r.text==='Studio'))
})

test('Wasm / narrow records keep custom cells, sort and dispatch actions by source row',async t=>{
  for(const width of [390,1080]){
    const w=await openWindow(ui,width,820,true)
    t.after(()=>w.close())
    const state={picked:"",sort:0,row:0}
    const widget=run({...catalog.table.widgets[0],state,initialState:state,
      program:`export default function People({ui,state}){
        return ui.dataGrid([{id:"a",name:"Zoe",city:"Oslo",price:17,status:"Active"},
          {id:"b",name:"Ana",city:"Lima",price:2,status:"Pending"}],
          ["name","city","price",ui.tableColumn("status").badge("mint")],
          {sort:"sort",bind:"row",rowActions:r=>ui.button("Open "+r.name).onClick(()=>state.picked=r.id)})
      }`})
    w.scene(JSON.stringify({title:'People',widgets:[widget]}),true)
    let now=1,frame=w.step(now)
    function click(r){
      assert.ok(r,frame.runs.map(r=>r.text).join('/'))
      const point=[0,(r.x+r.w/2)*16,(r.y+r.h/2)*16]
      w.step(++now,EV.down,...point)
      frame=w.step(++now,EV.up,...point)
    }
    const find=t=>frame.runs.find(r=>r.text===t)
    assert.equal(find("Zoe").y===find("Oslo").y,width===1080)
    assert.ok(find("Pending"))
    click(frame.runs.find(r=>r.text.startsWith("name")))
    assert.equal(frame.snapshot.state.sort,1)
    assert.ok(find("Ana").y<find("Zoe").y)
    click(find("Ana"))
    assert.equal(frame.snapshot.state.row,2)
    click(find("Open Ana"))
    assert.equal(run({...widget,state:frame.snapshot.state},frame.snapshot.action).state.picked,"b")
  }
})
test('Wasm / custom button cells sort by numeric values and dispatch to the original record',async t=>{
  const w=await openWindow(ui,520,420,true)
  t.after(()=>w.close())
  const widget=run({...recipes.crm.widgets[0],state:{sort:1,row:0,picked:''},initialState:{sort:1,row:0,picked:''},
    program:`export default function Page({ui,state}){
      return ui.resourceTable([{id:"a",price:20},{id:"z",price:3}],[
        ui.tableColumn("price").label("Cost").render((value,row)=>
          ui.button("Buy "+row.id).onClick(()=>state.picked=row.id))
      ],{sort:"sort",bind:"row"})
    }`})
  w.scene(JSON.stringify({title:'Shop',widgets:[widget]}),true)
  const first=w.step(1).runs.find(r=>r.text.startsWith('Buy'))
  assert.equal(first.text,'Buy z')
  const step=(time,event)=>w.step(time,event,0,(first.x+first.w/2)*16,(first.y+first.h/2)*16)
  step(2,EV.down)
  const {state,action}=step(3,EV.up).snapshot
  assert.equal(state.row,0)
  assert.equal(run({...widget,state},action).state.picked,'z')
})

test('Wasm / row controls follow source records across sorting, filtering and pagination',async t=>{
  const w=await openWindow(ui,720,700,true)
  t.after(()=>w.close())
  let time=1
  const crm=recipes.crm.widgets[0]
  for(const [query,page,id] of [['',0,'co5'],['',1,'co2'],['north',0,'co1']]){
    const widget=run({...crm,state:{...crm.state,sort:1,query,page}})
    w.scene(JSON.stringify({title:'CRM',widgets:[widget]}),true)
    const r=w.step(time++).runs.find(r=>r.text==='Open')
    assert.ok(r)
    const step=ev=>w.step(time++,ev,0,(r.x+r.w/2)*16,(r.y+r.h/2)*16)
    step(EV.down)
    const {state,action}=step(EV.up).snapshot
    assert.equal(state.row,0)
    assert.equal(run({...widget,state},action).state.account,id)
  }
})

test('Wasm / related contacts, task edits and regional sales update their views',async t=>{
  const w=await openWindow(ui,720,740,true)
  t.after(()=>w.close())
  let time=0
  function act(widget,action,changes={}) {
    const page=run({...widget,state:{...widget.state,...changes}},action)
    w.scene(JSON.stringify({title:'Test',widgets:[page]}),true)
    assert.ok(w.step(++time).runs.length)
    return page
  }
  let page=act(recipes.crm.widgets[0],'onClick:open-co1')
  assert.equal(page.state.route,'accounts.account')
  page=act(page,'onClick:new-contact')
  assert.equal(page.state.route,'accounts.account.contact')
  assert.deepEqual(page.detail.trail,['Northwind','New contact'])
  const root=act(page,'back:0')
  assert.equal(root.state.route,'accounts')
  assert.equal(root.state.account,'')
  const parent=act(page,'back:1',{company:'Draft'})
  assert.equal(parent.state.route,'accounts.account')
  assert.equal(parent.state.company,'Draft')
  assert.equal(parent.state.account,'co1')
  page=act(page,page.detail.column.at(-1).buttonGroup[1].onClick.script,{person:'Bee',email:'bee@example.org'})
  assert.equal(page.state.contacts,undefined)
  assert.equal(rows(page,'contacts').at(-1).company,'co1')
  page=act(page,'onClick:save',{company:'Renamed'})
  assert.equal(page.state.companies,undefined)
  assert.equal(rows(page,'companies')[0].name,'Renamed')
  page=act(page,'onClick:new')
  page=act(page,'onClick:save',{company:'Studio',amount:'4000'})
  assert.equal(rows(page,'companies').at(-1).amount,4000)
  const reordered=act(recipes.planner.widgets[0],'onColumnMove:board:0:2')
  assert.deepEqual(reordered.state.lanes.map(l=>l.id),['doing','done','todo'])
  page=act(recipes.planner.widgets[0],'onMove:board:0:0:1:0')
  assert.equal(rows(page,'tasks').find(t=>t.id==='task1').column,'doing')
  page=act(page,'onMove:board:1:0:0:0')
  page=act(page,'onClick:new')
  page=act(page,'onClick:save',{name:'Test task',lane:2})
  assert.equal(page.state.tasks.at(-1).column,'done')
  page=act(page,'onClick:edit-task5',{view:1})
  page=act(page,'onClick:save',{name:'Review',lane:1})
  assert.equal(page.state.tasks.at(-1).name,'Review')
  const tasks=structuredClone(page.state.tasks)
  tasks[0].column='done'
  page=act(page,'mount',{tasks,view:0})
  assert.equal(page.detail.column[1].text,'2 of 5 tasks complete')
  assert.equal(rows(page,'tasks')[0].column,'done')
  const dashboard=recipes.insights.widgets[0]
  page=act(dashboard,dashboard.detail.column[0].row[1].onChange.script,{region:2,chart:1,page:2})
  assert.equal(page.state.page,0)
  assert.deepEqual(page.detail.column[2].card[1].chart,[12,21,17,25,24,32])
  assert.equal(page.detail.column.at(-1).table.length,7)
})

test('Wasm / composed controls render through the native parser',async t=>{
  const w=await openWindow(ui,520,580,true)
  t.after(()=>w.close())
  const state={open:1,tab:0,split:50,query:'',picked:0,date:'',items:['One','Two']}
  let time=0
  for(const body of [
    `ui.column(ui.breadcrumbs("Home","Team"),ui.avatarGroup(["Ada Lane","Bo"]),
      ui.avatar("AL").presence("away"),ui.kbd("Ctrl K"),ui.descriptionList({Plan:"Team"}),
      ui.badge("Trial").onRemove(()=>state.open=0))`,
    `ui.tree([{bind:"open",label:"Inbox",children:[{label:"News"}]}])`,
    `ui.notifications([["Today","New member"]])`,
    `ui.panels("split",ui.text("Left"),ui.text("Right"))`,
    `ui.verticalTabs("tab",{Home:ui.text("Welcome"),Team:ui.text("Members")})
      .icons(["star","plus"]).badges(["","2"])`,
    `ui.column(ui.datePresets("date",[["Launch","2026-12-01"]]),
      ui.notice("Saved",()=>state.open=0,50),ui.searchSelect("query","picked",()=>[[1,"One"]]))`,
    `ui.repeater(state.items,row=>ui.text(row),()=>state.items.push("New"))`
  ]) {
    const page=run({...catalog.input.widgets[0],state,initialState:state,
      program:`export default function Sample({ui,state}){return ui.page().density("md").detail(${body})}`})
    w.scene(JSON.stringify({title:'Sample',widgets:[page]}),false)
    assert.ok(w.step(++time).runs.length,body)
  }
})

test('Wasm / canvas search focuses the field and opens a matching app at both widths',async t=>{
  for(const width of [360,1024]){
    const w=await openWindow(ui,width,680,true)
    t.after(()=>w.close())
    const workspace={title:"Test",widgets:[{...catalog.card.widgets[0],title:"Research"}]}
    w.scene(JSON.stringify({workspace,showcase:workspace,samples:{}}),false)
    w.step(1)
    const frame=w.step(2,EV.key,1,112,0)
    const search=frame.controls.find(c=>c.name==="Search title, ID or group…")
    assert.ok(search)
    assert.equal(frame.focus,search.id)
    assert.ok(frame.controls.some(c=>c.overlay && c.name===`Research ${workspace.widgets[0].id}`))
    assert.equal(w.step(3,EV.key,0,63233,0).focus,search.id)
    w.step(4,EV.key,0,63232,0)
    w.step(5,EV.key,0,13,0)
    const checkBar=frame=>assert.ok(frame.surfaces.some(p=>p.visible && (p.slotId&7)===0 &&
      p.opacity===1 && p.rect[0]===0 && p.rect[1]===0 && p.rect[2]===width && p.rect[3]===52))
    for(let ms=25;ms<600;ms+=20) checkBar(w.step(ms))
    assert.ok(w.step(1000).runs.some(r=>r.text==="Research"))
    w.step(1001,EV.key,0,27,0)
    for(let ms=1021;ms<1500;ms+=20) checkBar(w.step(ms))
  }
})
test('Wasm / command shortcut focuses search and Return runs the first match',async t=>{
  const w=await openWindow(ui,420,380,true)
  t.after(()=>w.close())
  const widget=run({...catalog.input.widgets[0],state:{query:'se',picked:0},initialState:{query:'se',picked:0},
    program:`export default function Commands({ui,state}) {
      return ui.commandPalette("query",[["Open",()=>state.picked=1],["Settings",()=>state.picked=2]])
    }`})
  w.scene(JSON.stringify({title:'Commands',widgets:[widget]}),false)
  const search=w.step(1).controls.find(c=>c.name==='Find a command…')
  assert.equal(w.step(2,EV.key,3,107,0).focus,search.id)
  assert.equal(run(widget,w.step(3,EV.key,0,13,0).snapshot.action).state.picked,2)
})

test('Wasm / nested dropdown shortcuts act on the innermost menu',async t=>{
  const w=await openWindow(ui,420,380,true)
  t.after(()=>w.close())
  const widget=run({...catalog.dropdown.widgets[0],state:{count:0},initialState:{count:0},
    program:`export default function Menu({ui,state}) {
      return ui.dropdown(
        ui.divider(true).label("Tools"),
        ui.button("Reset").shortcut("r").onClick(()=>state.count=1),
        ui.dropdown(ui.button("Rename").shortcut("r").onClick(()=>state.count=2)).label("More")
      ).label("Open")
    }`})
  w.scene(JSON.stringify({title:'Menu',widgets:[widget]}),false)
  let time=1
  for(const label of ['Open','More']){
    const r=w.step(time++).runs.find(run=>run.text.startsWith(label))
    assert.ok(r,label)
    for(const ev of [EV.down,EV.up]) w.step(time++,ev,0,(r.x+r.w/2)*16,(r.y+r.h/2)*16)
  }
  const frame=w.step(time++)
  assert.ok(frame.runs.some(r=>r.text.startsWith('Rename')))
  const {action}=w.step(time++,EV.key,0,114,0).snapshot
  assert.equal(run(widget,action).state.count,2)
})

test('Wasm / units stay outside the editor and field errors replace help',async t=>{
  const w=await openWindow(ui,380,240,true)
  t.after(()=>w.close())
  const page=run(catalog.number.widgets[0])
  const load=(widget,light)=>{
    const detail={...widget.detail,prefix:'About'}
    w.scene(JSON.stringify({title:'Plan',widgets:[{...widget,detail}]}),light)
  }
  load(page,false)
  const frame=w.step(1)
  const find=(f,text)=>f.runs.find(r=>r.text===text)
  const field=frame.controls.find(c=>c.value==='5')
  assert.ok(find(frame,'Your plan includes 10 seats.'))
  const [x,y,width]=field.rect
  assert.ok(find(frame,'About').x<x && find(frame,'seats').x>=x+width-1)
  for(const [i,kind] of [EV.down,EV.up].entries()) w.step(2+i,kind,0,(x+10)*16,(y+10)*16)
  assert.ok(w.edit(4,field.id,EDIT_OP.paste,0,1,'12'))
  const next=w.step(5,EV.key,0,13,0).snapshot
  assert.equal(next.state.value,12)
  assert.equal(next.action,'mount')
  load(run({...page,state:next.state},next.action),true)
  const invalid=w.step(6)
  assert.ok(!find(invalid,'Your plan includes 10 seats.'))
  assert.ok(invalid.runs.some(r=>r.text.includes('Choose 10 seats')))
  load(page,true)
  assert.ok(find(w.step(7),'Your plan includes 10 seats.'))
})

test('fluent controls render in Blood and dispatch submit, click and reset',async t=>{
  const program=readFileSync('examples/pages/GreetingForm.js','utf8')
  const {defaults:state}=splitPage(readFileSync('examples/fluent.js','utf8'))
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
    const download=splitPage(read(`../pages/${slug}.js`).toString())
    assert.equal(page.program,download.program,slug)
    try {
      assert.doesNotMatch(page.program,/\?\?=/)
      assert.deepEqual(page.state,initial)
      assert.deepEqual(download.defaults,initial)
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
      for(const [width,light] of [[660,false],[420,true],[320,true]]){
        w.scene(JSON.stringify({title:'Preview',widgets:[widget,...related]}),light)
        const frame=w.step(performance.now(),EV.resize,0,width*16,height*16)
        assert.deepEqual(frame.snapshot.state,widget.state)
        for(const run of frame.runs) {
          assert.ok(run.size>=10,`${slug}: undersized text at ${width}px`)
          assert.ok(run.x>=-1 && run.y>=-1 && run.x+run.w<=width+1 && run.y+run.h<=height+1,
            `${slug}: ${run.text} extends outside the ${width} × ${height} preview`)
        }
        assert.ok(frame.count>1 || frame.runs.length || frame.triCount || frame.strokeCount || frame.controls.length || slug==='space','empty frame')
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
      const data=new DataView(frame.strokes.buffer,frame.strokes.byteOffset)
      const arcs=[]
      for(let i=0;i<frame.strokeCount;i++){
        const offset=i*STRIDE.stroke
        if(data.getUint32(offset+STROKE.meta+12,true)===STROKE_KIND.arc) arcs.push(offset)
      }
      assert.equal(arcs.length,1)
      // The arc's control vector is [centerX, centerY, start, end].
      return data.getFloat32(arcs[0]+STROKE.ctrl+8,true)
    }
    const start=angle(1)
    assert.ok(Math.abs(angle(251)-start-(reduced?0:Math.PI/2))<0.001)
    w.scene(JSON.stringify({title:'Preview',widgets:[{...widget,detail:{text:'Done'}}]}),false)
    assert.equal(w.step(501).wakeup.kind,'idle')
  }
})
async function openControl(t,slug,configure=()=>{}){
  const w=await openWindow(ui,360,catalog[slug].height,true)
  t.after(()=>w.close())
  const widget=run(catalog[slug].widgets[0])
  configure(widget.detail)
  w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
  let frame=w.step(1)
  let now=1
  const point=(x,y)=>{
    w.step(++now,EV.down,0,x*16,y*16)
    frame=w.step(++now,EV.up,0,x*16,y*16)
  }
  const click=text=>{
    const target=frame.controls.find(c=>c.name===text)
    if(target){
      const [x,y,width,height]=target.rect
      return point(x+width/2,y+height/2)
    }
    const run=frame.runs.find(r=>r.text===text)
    assert.ok(run,`missing ${text}`)
    point(run.x+run.w/2,run.y+run.h/2)
  }
  const edit=(old,text)=>{
    const field=frame.controls.find(c=>c.value===old && ['Search options','HH:MM'].includes(c.name))
    assert.ok(field,`missing field ${old}`)
    const [x,y,b,h]=field.rect
    point(x+b/2,y+h/2)
    assert.ok(w.edit(++now,field.id,EDIT_OP.paste,0,old.length,text))
    frame=w.step(++now)
  }
  return {click,edit,outside:()=>point(2,2),get frame(){return frame}}
}
test('Wasm / select filters grouped choices locally and preserves original indexes',async t=>{
  const menu=await openControl(t,'select')
  menu.click('Engineering')
  menu.edit('','xyz')
  assert.ok(menu.frame.runs.some(r=>r.text==='No results'))
  assert.equal(menu.frame.snapshot.state.team,1)
  menu.outside()
  menu.click('Engineering')
  assert.ok(menu.frame.runs.some(r=>r.text==='Product'))
  menu.edit('','ReSe')
  assert.ok(!menu.frame.runs.some(r=>r.text==='Product'))
  assert.ok(menu.frame.runs.some(r=>r.text==='Insights'))
  menu.click('Research')
  assert.equal(menu.frame.snapshot.state.team,2)
  const short=await openControl(t,'select',n=>n.searchable=false)
  short.click('Engineering')
  assert.ok(!short.frame.controls.some(c=>c.name==='Search options'))
  short.click('Design')
  assert.equal(short.frame.snapshot.state.team,0)
})
test('Wasm / date and time edits stay local until Apply',async t=>{
  const picker=await openControl(t,'datetimepicker')
  picker.click('December 15, 2026 · 14:30')
  picker.click('16')
  picker.edit('14:30','24:15')
  picker.click('Apply')
  assert.equal(picker.frame.snapshot.state.start,'2026-12-15T14:30')
  picker.outside()
  picker.click('December 15, 2026 · 14:30')
  picker.click('17')
  picker.edit('14:30','08:45')
  assert.equal(picker.frame.snapshot.state.start,'2026-12-15T14:30')
  picker.click('Apply')
  assert.equal(picker.frame.snapshot.state.start,'2026-12-17T08:45')
  assert.equal(picker.frame.snapshot.action,'mount')
})
test('Wasm / outside clicks dismiss the calendar before the parent dialog',async t=>{
  const w=await openWindow(ui,800,620,true)
  t.after(()=>w.close())
  const widget=run(catalog.datepicker.widgets[0])
  widget.detail={dialog:[widget.detail.column[0]],label:'Schedule'}
  w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
  let now=1
  let frame=w.step(now)
  const click=(x,y)=>{
    w.step(++now,EV.down,0,x*16,y*16)
    frame=w.step(++now,EV.up,0,x*16,y*16)
  }
  click(100,30)
  const field=frame.runs.find(r=>r.text==='December 15, 2026')
  assert.ok(field)
  click(field.x+10,field.y+6)
  assert.ok(frame.runs.some(r=>r.text==='December 2026'))
  click(4,4)
  assert.ok(!frame.runs.some(r=>r.text==='December 2026'))
  assert.ok(frame.controls.some(c=>c.name==='Close'))
  click(4,4)
  assert.ok(!frame.controls.some(c=>c.name==='Close'))
})
test('Wasm / month, range and context menu open beside their triggers',async t=>{
  const month=await openControl(t,'monthpicker')
  month.click('December 2026')
  month.click('Next year')
  month.click('Feb')
  assert.equal(month.frame.snapshot.state.value,'2027-02')
  const range=await openControl(t,'daterange')
  range.click('2026-12-01 – 2026-12-20')
  range.click('10')
  assert.equal(range.frame.snapshot.state.value,'2026-12-01/2026-12-20')
  range.click('Previous month')
  range.click('30')
  assert.equal(range.frame.snapshot.state.value,'2026-11-30/2026-12-10')
  const menu=await openControl(t,'contextmenu')
  menu.click('Review draft')
  assert.ok(menu.frame.runs.some(r=>r.text==='Review the draft'))
  assert.ok(!menu.frame.controls.some(c=>c.name==='Close'))
  menu.outside()
  assert.ok(!menu.frame.runs.some(r=>r.text==='Review the draft'))
})
test('Wasm / date picker browses, cancels and commits a full date',async t=>{
  const picker=await openControl(t,'datepicker')
  const {click}=picker
  click('December 15, 2026')
  click('Next month')
  assert.ok(picker.frame.runs.some(r=>r.text==='January 2027'))
  assert.equal(picker.frame.snapshot.state.due,'2026-12-15')
  picker.outside()
  click('December 15, 2026')
  click('Next year')
  click('Next month')
  click('Next month')
  assert.ok(picker.frame.runs.some(r=>r.text==='February 2028'))
  click('29')
  const {frame}=picker
  assert.equal(frame.snapshot.state.due,'2028-02-29')
  assert.equal(frame.snapshot.action,'mount')
  assert.ok(frame.runs.some(r=>r.text==='Selected: 2028-02-29'))
})
for(const [slug,label,field,value] of [
  ['multiselect','Engineering','value','0,2,1'],
  ['transfer','Engineering','value',''],
  ['command','Engineering','index',1],
  ['combo','Engineering','value','Engineering'],
  ['calendar','21','value',21],
]){
  test(`Wasm / ${slug} row updates its binding`,async t=>{
    const w=await openWindow(ui,420,catalog[slug].height,true)
    t.after(()=>w.close())
    const widget=run(catalog[slug].widgets[0])
    w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),true)
    const text=w.step(1).runs.find(r=>r.text===label)
    assert.ok(text)
    const x=(text.x+text.w/2)*16,y=(text.y+text.h/2)*16
    w.step(10,EV.down,0,x,y)
    assert.equal(w.step(20,EV.up,0,x,y).snapshot.state[field],value)
  })
}
for(const width of [470,1080]){
  test(`Wasm / dialog footer reserves browser text widths at ${width}px`,async t=>{
    const w=await openWindow(ui,width,790,true)
    t.after(()=>w.close())
    const widget=run(catalog.dialog.widgets[0])
    widget.detail.primary.button='Add company'
    w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
    w.step(1)
    w.step(2,EV.down,0,100*16,30*16)
    const {runs}=w.step(3,EV.up,0,100*16,30*16)
    // Chromium Canvas: 600 13px system-ui measures 42.63 and 85.95 CSS px.
    const cancel=runs.find(r=>r.text==='Cancel')
    const add=runs.find(r=>r.text==='Add company')
    assert.ok(add?.w>=86,`Add company: ${add?.w}px`)
    assert.ok(cancel?.w>=43,`Cancel: ${cancel?.w}px`)
    assert.ok(cancel.x+cancel.w<=add.x && add.x+add.w<=width)
  })
}
for(const kind of ['dialog','drawer']){
  test(`Wasm / ${kind} only dismisses on backdrop clicks when enabled`,async t=>{
    for(const [width,dismissible] of [[800,undefined],[360,true],[660,false]]){
      const w=await openWindow(ui,width,364,true)
      t.after(()=>w.close())
      const widget=run(catalog[kind].widgets[0])
      if(dismissible===undefined) delete widget.detail.dismissible
      else widget.detail.dismissible=dismissible
      w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
      let time=1
      w.step(time)
      const click=(x,y)=>{
        w.step(time+=10,EV.down,0,x*16,y*16)
        return w.step(time+=10,EV.up,0,x*16,y*16)
      }
      const close=frame=>frame.controls.find(c=>c.name==='Close')
      assert.ok(close(click(100,30)))
      const panel=click(kind==='drawer'?width-45:width/2,180)
      assert.ok(close(panel),'blank space inside the panel')
      const outside=click(5,180)
      assert.equal(!!close(outside),dismissible===false)
      assert.deepEqual(outside.snapshot.state,widget.state)
      if(dismissible===false){
        const [x,y,b,h]=close(outside).rect
        assert.ok(!close(click(x+b/2,y+h/2)))
      }
    }
  })
}
test('responsive accordion keeps mobile state while wide panes show inline content',async t=>{
  const state={open:0}
  const widget=run({...catalog.accordion.widgets[0],state,initialState:state,
    program:`export default function Totals({ui}){
      return ui.column(ui.accordion(ui.text("Chart")).label("Summary").bind("open").breakpoint(600),
        ui.text("Transactions"))
    }`})
  for(const width of [390,1080]){
    const w=await openWindow(ui,width,520,true)
    t.after(()=>w.close())
    w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
    let frame=w.step(1)
    const find=text=>frame.runs.find(r=>r.text===text)
    assert.ok(find("Transactions"))
    assert.equal(!!find("Chart"),width===1080)
    assert.equal(!!find("Summary"),width===390)
    assert.equal(frame.snapshot.state.open,0)
    if(width===390){
      const {x,y,w:span,h}=find("Summary")
      const point=[0,(x+span/2)*16,(y+h/2)*16]
      w.step(2,EV.down,...point)
      frame=w.step(3,EV.up,...point)
      assert.equal(frame.snapshot.state.open,1)
      assert.ok(find("Chart") && find("Transactions"))
      w.step(4,EV.down,...point)
      frame=w.step(5,EV.up,...point)
      assert.equal(frame.snapshot.state.open,0)
      assert.ok(!find("Chart"))
    }
  }
})
test('Wasm / accordion headers toggle independently across the whole row',async t=>{
  const w=await openWindow(ui,420,310,true)
  t.after(()=>w.close())
  const widget=run(catalog.accordion.widgets[0])
  w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
  let time=1
  const click=(x,y)=>{
    w.step(time+=10,EV.down,0,x*16,y*16)
    return w.step(time+=10,EV.up,0,x*16,y*16)
  }
  const frame=w.step(time)
  assert.ok(frame.runs.some(r=>r.text.includes('Open Settings')))
  const collapsed=click(395,36)
  assert.equal(collapsed.snapshot.state.invites,0)
  assert.ok(!collapsed.runs.some(r=>r.text.includes('Open Settings')))
  assert.equal(click(40,86).snapshot.state.roles,1)
  assert.deepEqual(click(40,36).snapshot.state,{invites:1,roles:1,access:0})
})
test('Wasm / the drawer backdrop follows the moving edge',async t=>{
  const w=await openWindow(ui,800,364,false)
  t.after(()=>w.close())
  const widget=run(catalog.drawer.widgets[0])
  delete widget.detail.dismissible
  w.scene(JSON.stringify({title:'Preview',widgets:[widget]}),false)
  w.step(1)
  w.step(20,EV.down,0,100*16,30*16)
  w.step(30,EV.up,0,100*16,30*16)
  const field=w.step(75).controls.find(c=>c.value==='Meridian')
  assert.ok(field.rect[0]>470)
  // This point is inside the final drawer but still on the backdrop.
  w.step(76,EV.down,0,420*16,180*16)
  w.step(77,EV.up,0,420*16,180*16)
  assert.ok(!w.step(1200).controls.some(c=>c.name==='Close'))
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
    assert.ok(!saved.controls.some(c=>c.name==='Close'))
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
        assert.ok(y>control(frame,'Close').rect[1])
        for(const name of ['Close','Cancel','Submit']){
          const result=click(input(),name)
          assert.ok(!control(result,'Close'))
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
      const moving=input(EV.move,500,32).snapshot
      assert.equal(moving.state.value,78)
      assert.ok(!moving.action)
      const released=input(EV.up,500,32).snapshot
      assert.equal(released.state.value,78)
      assert.equal(released.action,'mount')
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
    assert.ok(frame.surfaces.some(s=>s.visible && s.slotId===0x80000005))
    assert.ok(frame.count>0 || frame.strokeCount>0 || frame.runs.length>0)
    assert.throws(()=>w.scene('{}',false))
    assert.deepEqual(input().snapshot.state,widget.state)
  })
}
