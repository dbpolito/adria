import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {app} from './native.mjs'
import {modifiers,pageModifiers,embedSdk} from './primitives.js'
import {helperModifiers} from './modifiers.js'
import {buildGuide} from './guide.mjs'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

test('repeat mounts re-read SQLite and match the full filter, including after rollback',async t=>{
  const root=await workspace(t)
  const {call}=await client(t,root)
  const source=`export default function Queue({ui,state,db}){
    const jobs=db.table("jobs").where("team",state.team)
    return ui.column(ui.text(jobs.count()+" "+jobs.get()[0].name),
      ui.button("Rename").key("rename").onClick(()=>jobs.update({name:"Temporary"})))
  }
export const defaults = {"team":"A"}`
  const files=[{path:"migrations/2026_12_28_000001_jobs.js",content:`export default function Jobs({schema,db}){
    schema.create("jobs",t=>{t.id();t.string("team");t.string("name")})
    db.table("jobs").insert([{team:"A",name:"First"},{team:"B",name:"Second"}])
  }`}]
  const {id}=await call("create_app",{revision:1,source,files})
  const read=async team=>(await call("render_app",{id,state:{team}})).widget.detail.column[0].text
  assert.equal(await read("A"),"1 First")
  // Change the fixture without a revision bump to prove no result is cached.
  const db=new DatabaseSync(join(root,"state.sqlite"))
  try{db.exec("UPDATE app_queue__jobs SET name='Updated' WHERE team='A'")}finally{db.close()}
  assert.equal(await read("A"),"1 Updated")
  assert.equal(await read("B"),"1 Second")
  await call("test_workflow",{id,steps:[{action:"onClick:rename",expectText:"1 Temporary"}]})
  assert.equal(await read("A"),"1 Updated")
})

async function workspace(t){
  const dir=await mkdtemp(join(tmpdir(),'adria-author-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const root=join(dir,'Test.workspace')
  execFileSync(app,['--init-workspace',root])
  return root
}

async function client(t,root,...flags){
  const child=spawn(app,['--mcp','--workspace',root,...flags],{env:{...process.env,PATH:'',HOME:root,USERPROFILE:root}})
  const output=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  let seq=0,stderr=''
  child.stderr.on('data',chunk=>stderr+=chunk)
  t.after(()=>child.kill())
  const send=(message)=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
  async function request(method,params){
    const id=++seq
    send({id,method,params})
    const {value}=await output.next()
    assert.ok(value,stderr||'server exited')
    const reply=JSON.parse(value)
    assert.equal(reply.id,id)
    assert.ok(!reply.error,JSON.stringify(reply.error))
    return reply.result
  }
  const info=await request('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}})
  assert.equal(info.serverInfo.name,'adria')
  send({method:'notifications/initialized'})
  const {tools}=await request('tools/list',{})
  const call=async(name,args={})=>{
    const reply=await request('tools/call',{name,arguments:args})
    if(reply.isError) throw Error(reply.content[0].text)
    assert.deepEqual(reply.structuredContent,JSON.parse(reply.content[0].text))
    return reply.structuredContent
  }
  return {call,tools,request}
}

test('overlay discovery and validation before opening a display',async t=>{
  const root=await workspace(t)
  const {call,tools}=await client(t,root)
  assert.equal(tools.find(x=>x.name==='show_overlay').inputSchema.properties.glass.default,false)
  assert.equal(tools.find(x=>x.name==='show_overlay').inputSchema.properties.preview.default,false)
  for(const name of ['show_overlay','close_overlay','list_overlays']){
    assert.equal(tools.find(x=>x.name===name).annotations.readOnlyHint,name==='list_overlays')
  }
  assert.deepEqual(await call('list_overlays'),{names:[]})
  assert.deepEqual(await call('close_overlay',{name:'missing'}),{names:[]})
  const show=params=>call('show_overlay',{name:'test',content:{text:'Ready'},...params})
  await assert.rejects(show({name:'../bad'}),/identifier/)
  await assert.rejects(show({id:'also'}),/exactly one/)
  await assert.rejects(show({width:1}),/width/)
  await assert.rejects(show({anchor:'center',x:10}),/offsets/)
  await assert.rejects(show({seconds:0}),/seconds/)
  await assert.rejects(call('show_overlay',{name:'test',id:'missing'}),/Unknown app/)
  for(const flag of ['--read-only','--agent']){
    const restricted=await client(t,root,flag)
    assert.ok(!restricted.tools.some(tool=>tool.name.includes('overlay')))
    await assert.rejects(restricted.call('list_overlays'),/disabled|unknown/i)
  }
})

test('repeated find batches small tables, respects filters and invalidates on writes',async t=>{
  const {call}=await client(t,await workspace(t))
  const files=[{path:'migrations/2026_12_28_000001_rules.js',content:`export default function Rules({schema,db}){
    schema.create("rules",t=>{t.string("id");t.string("label")})
    db.table("rules").insert([{id:"key 0",label:"A"},{id:"key 48",label:"B"}])
    schema.create("large",t=>{t.id();t.integer("value")})
    db.table("large").insert(Array.from({length:65},(_,i)=>({id:i+1,value:i})))
  }`}]
  const source=`export default function Schedule({ui,db}){
    const rules=db.table("rules"),large=db.table("large")
    const matches=Array.from({length:60},(_,i)=>rules.find("key "+i)?.label).join("")
    const excluded=rules.where("label","A").find("key 48")
    return ui.column(ui.text(matches+" "+!!excluded+" "+large.find(1).value+" "+large.find(65).value),
      ui.button("Change").key("change").onClick(()=>{
        rules.where("id","key 48").update({label:"C"})
        if(rules.find("key 48").label!=="C") throw Error("Stale lookup")
      }))
  }`
  const {id}=await call("create_app",{source,files,revision:1})
  const read=async()=> (await call("render_app",{id})).widget.detail.column[0].text
  assert.equal(await read(),"AB false 0 64")
  const result=await call("simulate_action",{id,action:"onClick:change"})
  assert.equal(result.widget.detail.column[0].text,"AC false 0 64")
  assert.equal(await read(),"AB false 0 64")
})

test('database replay preserves wall time through timestamped writes',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Log({ui,db}){
    const log=db.table("events")
    const stamp=new Date().toISOString()
    if(new Date(Date.UTC(2026,0,1)).getUTCFullYear()!==2026 || Date.parse(stamp)!==Date.now()) throw Error("Clock changed")
    return ui.column(ui.button("Log").key("log").onClick(()=>{
      log.insert({stamp})
      if(log.find(1).stamp!==new Date().toISOString()) throw Error("Replay changed")
    }),ui.text("Events "+log.count()))
  }`
  const files=[{path:'migrations/2026_12_28_000001_events.js',content:`export default function Events({schema}){
    schema.create("events",t=>{t.id();t.string("stamp")})
  }`}]
  const {id}=await call("create_app",{source,files,revision:1})
  const result=await call("simulate_action",{id,action:"onClick:log"})
  assert.equal(result.widget.detail.column[1].text,"Events 1")
})

test('workflow checks conditional callbacks after each temporary state patch',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Flags({ui,state}){
    const undo=ui.button("Undo").key("undo").onClick(()=>state.marked.pop())
    return ui.column(ui.text("Flags "+state.marked.length),state.marked.length?undo:null)
  }
export const defaults = {"marked":[]}`
  const {id}=await call("create_app",{source,revision:1})
  const undo={action:"onClick:undo",state:{marked:["a","b"]},expectText:"Flags 1"}
  const result=await call("test_workflow",{id,steps:[undo,{action:"onClick:undo",expectText:"Flags 0"}]})
  assert.deepEqual(result.widget.state.marked,[])
  await assert.rejects(call("test_workflow",{id,steps:[undo,{action:"onClick:undo",state:{marked:[]}}]}),/script callback/)
  assert.deepEqual((await call("get_state",{id})).state.marked,[])
})

test('workflow carries SQLite and bindings across actions without saving; audits and diffs stay private',async t=>{
  const root=await workspace(t)
  const {call}=await client(t,root)
  const source=`export default function Notes({ui,db,state}){
    const notes=db.table("notes")
    return ui.column(ui.input("draft").key("field"),
      ui.button("Add").key("add").onClick(()=>{notes.insert({name:state.draft});state.draft=""}),
      ui.text("Count "+notes.count()))
  }
export const defaults = {"draft":""}`
  const files=[{path:'migrations/2026_12_28_000001_notes.js',content:`export default function NotesTable({schema}){
    schema.create("notes",t=>{t.id();t.string("name")})
  }`}]
  const {id,revision}=await call("create_app",{source,files,revision:1})
  const reader=(await client(t,root,'--read-only')).call
  const steps=["First","Second"].map((draft,i)=>({state:{draft},action:"onClick:add",expectText:"Count "+(i+1),
    expectState:{draft:""},expectCounts:{notes:i+1}}))
  const result=await reader("test_workflow",{id,steps})
  assert.equal(result.completed,2)
  assert.equal(result.widget.state.draft,"")
  await assert.rejects(reader("test_workflow",{id,steps:[steps[1]]}),/step 1/)
  for(const [expectation,reason] of [[{expectState:{draft:"secret"}},/binding mismatch for draft/],
    [{expectState:{missing:null}},/binding mismatch for missing/],[{expectCounts:{notes:1}},/row count mismatch for notes/]]){
    await assert.rejects(reader("test_workflow",{id,steps:[steps[0],{...steps[1],...expectation}]}),error=>{
      assert.match(error.message,/step 2/)
      assert.match(error.message,reason)
      assert.doesNotMatch(error.message,/secret|First|Second/)
      return true
    })
  }
  await assert.rejects(reader("test_workflow",{id,steps:[]}))
  await assert.rejects(reader("test_workflow",{id,steps:[{action:"onClick:add",confirmed:true}]}))
  assert.equal((await reader("render_app",{id})).widget.detail.column[2].text,"Count 0")
  assert.equal((await reader("inspect_component",{id,key:"field"})).node.input,"draft")
  for(const name of ["audit_app","measure_app"]){
    const audit=await reader(name,{id})
    assert.equal(audit.detailNodes,4)
    assert.ok(audit.widgetBytes>source.length && audit.mountMicros>0 && audit.actions>0)
    assert.match(audit.accessibility[0],/label/)
  }
  const preview=await reader("preview_changes",{id,source:source.replace('"Add"','"Create"'),wide:true})
  assert.match(preview.diff,/Create/)
  assert.deepEqual(preview.createdTables,[])
  const migration='2026_12_28_000002_plans.js'
  const upgrade=await reader('preview_changes',{id,source,files:[...files,{path:'migrations/'+migration,
    content:`export default function Plans({schema}){
      schema.create("plans",t=>{t.id();t.string("label");t.shareWith("report")})
    }`}]})
  assert.deepEqual(upgrade.createdTables,[{migration,name:'plans',bound:false,readers:['report'],columns:{id:'integer',label:'string'}}])
  assert.doesNotMatch(JSON.stringify(await reader('database_schema',{id})),/plans/)
  assert.equal(preview.layout.wide,true)
  assert.equal((await reader("get_canvas")).revision,revision)
  assert.ok((await reader("suggest_components",{query:"invoice"})).names.includes("toCents"))
  for(const name of Object.keys((await reader("get_patterns")).patterns)){
    assert.ok((await reader("get_patterns",{name})).source)
  }
})

test('opaque component keys preserve identity independently of action separators',async t=>{
  const {call}=await client(t,await workspace(t))
  const keys=["task:1 / α","task%3A1%20%2F%20%CE%B1","plain-key"]
  const source=`export default function Tasks({ui,state}){
    return ui.column(state.ids.map(id=>ui.button("Pick").key(id).onClick(()=>state.selected=id)))
  }
export const defaults = ${JSON.stringify({ids:keys,selected:""})}`
  const {id}=await call("create_app",{source,revision:1})
  for(const key of keys){
    const {node}=await call("inspect_component",{id,key})
    assert.equal(node.key,key)
    assert.equal(node.onClick.script,"onClick:"+encodeURIComponent(key))
    const {widget}=await call("simulate_action",{id,action:node.onClick.script})
    assert.equal(widget.state.selected,key)
  }
  for(const bad of [" ","line\nbreak","α".repeat(257)]){
    await assert.rejects(call("validate_app",{source:source.replace("function Tasks","function Invalid").replace(JSON.stringify(keys),JSON.stringify([bad]))}),/Component key/)
  }
})

test('SQLite resource adds through the generated form and can edit the inserted row',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Clients({ui,db}){
    return ui.resource(db.table("clients"),{name:"draft"},{page:"page"})
  }
export const defaults = {"draft":"","selected":0,"mode":"","page":0}`
  const files=[{path:"migrations/2026_12_28_000001_clients.js",content:`export default function ClientsTable({schema}) {
    schema.create("clients",t=>{t.id();t.string("name")})
  }`}]
  const {id}=await call("create_app",{revision:1,source,files})
  const steps=[]
  let {widget}=await call("render_app",{id})
  const buttons=node=>!node||typeof node!=="object"?[]:node.button?[node]:Object.values(node).flatMap(buttons)
  for(const [label,draft] of [["Add"],["Save","Ada"],["Edit"],["Save","Lin"]]){
    const action=buttons(widget.detail).find(b=>b.button===label).onClick.script
    steps.push({action,...(draft?{state:{draft}}:{})})
    widget=(await call("test_workflow",{id,steps})).widget
  }
  assert.match(JSON.stringify(widget.detail),/Lin/)
  assert.doesNotMatch(JSON.stringify((await call("render_app",{id})).widget.detail),/Lin/)
})

test('related records require an explicit grant and support read-only lookups',async t=>{
  const root=await workspace(t)
  const {call}=await client(t,root)
  const files=[{path:'migrations/2026_12_28_000001_create_teams.js',content:`export default function Teams({schema,db}) {
    schema.create("teams",t=>{t.id();t.string("name");t.shareWith("report")})
    db.table("teams").insert({id:1,name:"Research"})
  }`}]
  files.push({path:'pages/Heading.js',content:'export default function Heading(props,{ui}) { return ui.text(props.name) }'})
  const owner=await call('create_app',{revision:1,source:`import Heading from "./pages/Heading.js"
export default function Directory({ui}) { return ui.component(Heading)({name:"Teams"}) }`,files})
  const source=`import Heading from "./pages/Heading.js"
export default function Report({ui,db}) {
    const team=db.related("directory","teams").find(1)
    return ui.responsive(180,ui.component(Heading)(team))
  }`
  const linked=[{path:'pages/Heading.js',fromApp:'directory'}]
  await assert.rejects(call('validate_app',{source:source.replace("Report","Other"),files:linked}),/not shared/)
  await assert.rejects(call('validate_app',{source:source.replace(".find(1)",".insert({id:2})"),files:linked}),/read-only/)
  const {id}=await call('create_app',{revision:owner.revision,source,files:linked})
  assert.equal((await call('render_app',{id})).widget.detail.row[0].text,'Research')
})

test('private backup retains bindings while template starts from defaults',async t=>{
  const root=await workspace(t)
  const {call}=await client(t,root)
  const {revision}=await call('get_canvas')
  const source=`export default function Notes({ui,state}) { return ui.text(state.note) }
export const defaults = {"note":"start"}`
  const created=await call('create_app',{source,revision})
  execFileSync(app,['--checkpoint',root,'before-edit'])
  for(const name of ['before-edit','../escape']) assert.throws(()=>execFileSync(app,['--checkpoint',root,name],{stdio:'pipe'}))
  await call('update_state',{revision:created.revision,id:'notes',state:{note:'private'}})
  assert.match(execFileSync(app,['--diff-checkpoint',root,'before-edit'],{encoding:'utf8'}),/notes: bindings changed/)
  execFileSync(app,['--restore-workspace',join(root,'.adria-history','before-edit'),root+'-prior'])
  assert.equal(JSON.parse(execFileSync(app,['--compile-workspace',root+'-prior'])).widgets[0].state.note,'start')
  const backup=root+'-backup', copy=root+'-copy', template=root+'.json'
  const bundle=root+'-bundle', attachment=root+'.txt'
  await writeFile(attachment,'sample attachment')
  execFileSync(app,['--add-asset',root,'note.txt',attachment])
  execFileSync(app,['--export-bundle',root,bundle])
  execFileSync(app,['--extract-asset',bundle,'note.txt',attachment+'.copy'])
  assert.equal(await readFile(attachment+'.copy','utf8'),'sample attachment')
  assert.throws(()=>execFileSync(app,['--add-asset',root,'../note.txt',attachment],{stdio:'pipe'}))
  execFileSync(app,['--backup-workspace',root,backup])
  execFileSync(app,['--export-template',root,template])
  assert.doesNotMatch(await readFile(template,'utf8'),/private/)
  execFileSync(app,['--import-workspace',copy,template])
  for(const [dir,note] of [[copy,'start'],[bundle,'start'],[backup,'private']]){
    assert.equal(JSON.parse(execFileSync(app,['--compile-workspace',dir])).widgets[0].state.note,note)
  }
})

test('code preview limits count UTF-8 bytes and require explicit copy support',async t=>{
  const {call}=await client(t,await workspace(t))
  const validate=(length,modifier)=>call('validate_app',{source:`export default function Export({ui}){
    return ui.code("α".repeat(${length}))${modifier}
  }`})
  assert.equal((await validate(16384,'.copyable()')).widget.detail.code.length,16384)
  await assert.rejects(validate(16385,'.copyable()'),/32768/)
  await assert.rejects(validate(1025,'.copyable(false)'),/2048/)
})

test('preview state, theme and page scroll stay local to one request',async t=>{
  const {call,request}=await client(t,await workspace(t))
  const source=`export default function Preview({ui,state}){
    return ui.column(Array.from({length:40},(_,i)=>ui.text(state.term+" "+i).color(i%2?"red":"green")))
  }
export const defaults = {"term":"Original"}`
  const {id,revision}=await call('create_app',{source,revision:1})
  const state={term:'Temporary'}
  assert.equal((await call('render_app',{id,state})).widget.detail.column[0].text,'Temporary 0')
  await assert.rejects(call('screenshot_app',{id,scrollY:-1}),/scrollY/)
  if(process.env.ADRIA_TEST_CAPTURE){
    const png=async args=>(await request('tools/call',{name:'screenshot_app',arguments:{id,width:390,height:400,...args}})).content[0].data
    const start=await png({})
    for(const args of [{light:true},{state},{scrollY:300}]) assert.ok(start!==await png(args),JSON.stringify(args))
    assert.ok(await png({scrollY:50000})===await png({scrollY:100000}))
  }
  const current=await call('get_state',{id})
  assert.equal(current.revision,revision)
  assert.equal(current.state.term,'Original')
})

test('offline query fixtures reach validation, layout, screenshots and isolated actions',async t=>{
  const root=await workspace(t)
  const {call,request}=await client(t,root)
  const source=`export default function Inbox({ui,query,tools,state,literal}) {
    if(!tools?.support?.list) return ui.text("Disconnected")
    const tickets=query("tickets",()=>{ throw Error("Loader ran") })
    if(tickets.error) return ui.text(tickets.error)
    if(tickets.loading) return ui.text("Loading")
    return ui.column(ui.button("Try tool").key("write").onClick(()=>tools.support.list()),
      ui.virtualList(tickets.data,row=>ui.text(row.subject)).virtual(["subject"]).key("inbox")
        .onItemClick(ticket=>{state.selected=ticket.id;return ui.drawer(ui.text(literal(ticket.subject))).secondary("Close")}))
  }
export const defaults = {"selected":""}`
  const fixtures={tools:['support.list'],queries:{tickets:{data:[{id:'α / 9',subject:'Test ticket'}]}}}
  const validation=await call('validate_app',{source,fixtures})
  assert.deepEqual(validation.widget.detail.column[1].lists[0].items,[['Test ticket']])
  const {id}=await call('create_app',{source,revision:1})
  const render=async queries=>(await call('render_app',{id,fixtures:{...fixtures,queries}})).widget.detail
  assert.equal((await render({})).text,'Loading')
  assert.equal((await render({tickets:{error:'Unavailable'}})).text,'Unavailable')
  assert.equal((await call('inspect_layout',{id,width:420,fixtures})).width,420)
  if(process.env.ADRIA_TEST_CAPTURE){
    const reply=await request('tools/call',{name:'screenshot_app',arguments:{id,fixtures}})
    assert.equal(reply.content[0].mimeType,'image/png')
  }
  const result=await call('simulate_action',{id,fixtures,action:'onItemClick:inbox:0:0'})
  assert.equal(result.widget.state.selected,'α / 9')
  assert.equal(result.cardDialog.drawer[0].text,'Test ticket')
  const scenario={id,fixtures,steps:[{action:'onItemClick:inbox:0:0',expectText:'Test ticket',expectState:{selected:'α / 9'}}]}
  for(let run=0;run<2;run++) assert.equal((await call('test_workflow',scenario)).completed,1)
  await assert.rejects(call('simulate_action',{id,fixtures,action:'onClick:write'}),/Offline fixtures/)
  assert.equal((await call('get_state',{id})).state.selected,'')
  assert.equal((await call('render_app',{id})).widget.detail.text,'Disconnected')
  await assert.rejects(call('update_state',{id,revision:2,state:{},fixtures}))
})

test('simulate a custom list drop by index without saving changes',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Queue({ui,state}){
    return ui.scroll(
      ui.dropZone("source",ui.draggable("job",ui.card(ui.text("Work")))).group("work"),
      ui.dropZone("done").group("work").onDrop(({item,target})=>state.log=item+":"+target)
    ).horizontal().key("jobs")
  }
export const defaults = {"log":""}`
  const {id}=await call('create_app',{revision:1,source})
  const result=await call('simulate_action',{id,action:'onMove:jobs:0:0:1:0'})
  assert.equal(result.widget.state.log,'job:done')
  assert.equal((await call('get_state',{id})).state.log,'')
  await assert.rejects(call('simulate_action',{id,action:'onMove:jobs:0:8:1:0'}),/Invalid list move/)
})

test('derived Kanban arrays support moves and drawers without copying query data to state',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Tickets({ui,state}) {
    const tasks=[{id:"issue:1",name:"Fix",column:state.status,owner:"Ana"}]
    return ui.kanban(tasks).bind(state.order.map(id=>({id,name:id}))).key("board")
      .onColumnMove(({from,to})=>ui.moveItem(state.order,from,state.order,to))
      .onCardClick(task=>ui.drawer(ui.text(task.owner)).secondary("Close"))
      .onCardMove(({task,toColumn})=>{
        if(tasks[0].column!==state.status || task.column!==toColumn) throw Error("Modified query result")
        state.status=toColumn
      })
  }
export const defaults = {"order":["open","done"],"status":"open"}`
  const {id}=await call('create_app',{revision:1,source})
  const move=await call('simulate_action',{id,action:'onCardMove:board:0:0:1:0'})
  assert.equal(move.widget.detail.kanban.tasks[0].column,'done')
  const columns=await call('simulate_action',{id,action:'onColumnMove:board:0:1'})
  assert.equal(columns.widget.detail.kanban.columns[0].id,'done')
  const click=await call('simulate_action',{id,action:'onCardClick:board:0'})
  assert.equal(click.cardDialog.drawer[0].text,'Ana')
})

test('simulate a Kanban click with a transient details dialog',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Tickets({ui,literal}) {
    return ui.kanban("tasks").bind("columns").key("board").onCardClick(task =>
      ui.dialog(ui.text(literal(task.owner))).title(literal(task.name)).secondary("Close"))
  }
export const defaults = {"columns":[{"id":"a","name":"Open"}],"tasks":[{"id":"t","name":"Bug","owner":"Lea","column":"a"}]}`
  const {id}=await call('create_app',{revision:1,source})
  const result=await call('simulate_action',{id,action:'onCardClick:board:0'})
  assert.equal(result.cardDialog.title,'Bug')
  assert.equal(result.cardDialog.dialog[0].text,'Lea')
  assert.equal(result.widget.cardDialog,undefined)
  await assert.rejects(call('simulate_action',{id,action:'onCardClick:board:1'}),/Unknown Kanban card/)
})

test('simulate saved callbacks in isolation and diagnose render errors',async t=>{
  const root=await workspace(t)
  const {call,request}=await client(t,root)
  const source=`export default function Count({ui,state,notify}) {
    return ui.column(ui.text(state.n),ui.button("Add").key("add").onClick(()=>{state.n++;notify("Total: "+state.n)}))
  }
export const defaults = {"n":1}`
  const {id,revision}=await call('create_app',{revision:1,source})
  const result=await call('simulate_action',{id,action:'onClick:add',state:{n:9}})
  assert.equal(result.widget.state.n,10)
  assert.equal(result.notification,'count: Total: 10')
  assert.equal((await call('get_state',{id})).state.n,1)
  assert.equal((await call('get_canvas')).revision,revision)
  assert.deepEqual((await call('get_errors')).errors,[])
  assert.equal((await call('inspect_layout',{id,width:420})).width,420)
  await assert.rejects(call('screenshot_app',{id,width:1}),/width/)
  if(process.env.ADRIA_TEST_CAPTURE){
    for(const name of ['screenshot_app','screenshot_canvas']){
      const result=await request('tools/call',{name,arguments:{...(name==='screenshot_app'?{id}:{}),width:640,height:480}})
      assert.equal(result.content[0].type,'image',result.content[0].text)
      const png=Buffer.from(result.content[0].data,'base64')
      assert.equal(png.toString('ascii',1,4),'PNG')
      assert.equal(png.readUInt32BE(16),640)
      assert.equal(png.readUInt32BE(20),480)
    }
  }
  await writeFile(join(root,'apps/count/index.js'),source.replace('ui.text','ui.invalid'))
  assert.equal((await call('get_errors')).errors[0].id,id)
})

test('desktop agent cannot discover or invoke deletion',{timeout:30000},async t=>{
  const root=await workspace(t)
  const {call,tools}=await client(t,root,'--agent')
  assert.ok(tools.some(x=>x.name==='create_app'))
  assert.ok(!tools.some(x=>x.name==='delete_app'))
  const {id,revision}=await call('create_app',{revision:1,source:"export default function Hello({ui}) {return ui.text('Hello')}"})
  await assert.rejects(call('delete_app',{id,revision,confirm:true}))
  assert.equal((await call('get_canvas')).revision,revision)
})

test('native authoring MCP: workspace, linked files, state, layout, conflict and rollback',{timeout:30000},async t=>{
  const root=await workspace(t)
  const {call,tools}=await client(t,root)
  assert.ok(tools.some(x=>x.name==='delete_app' && x.annotations.destructiveHint))
  const {revision}=await call('get_canvas')
  const source=`import Stats from "./pages/Stats.js"
export default function Sales({ui,state}) {
  return ui.page().title("Sales").detail(Stats({ui,state}))
}
export const defaults = {"n":4}`
  const files=[{path:'pages/Stats.js',content:`export default function Stats({ui,state}) { return ui.text("Total: "+state.n) }`}]
  const draft=await call('validate_app',{source,files})
  assert.equal(draft.widget.detail.text,'Total: 4')
  assert.deepEqual((await call('get_canvas')).canvas.widgets,[])
  const save=await call('create_app',{revision,source,files,position:[22,33,0.4]})
  assert.equal(save.id,'sales')
  const id=save.id
  await assert.rejects(call('update_state',{id,revision,state:{n:9}}),/revision/)
  const next=await call('update_state',{id,revision:save.revision,state:{n:9}})
  const edit={id,revision:next.revision,path:'pages/Stats.js',old:'Total:',replacement:'Items:'}
  await assert.rejects(call('edit_file',{...edit,path:'../index.js'}))
  await assert.rejects(call('update_app',{id,revision:next.revision,source:'export default function Broken({ui}) { return ui.missing() }'}))
  const saved=await call('edit_file',edit)
  assert.match((await call('get_app',{id})).files[0].content,/Items:/)
  assert.equal((await call('render_app',{id})).widget.detail.text,'Items: 9')
  const layout=await call('update_canvas',{revision:saved.revision,title:'Work',widgets:[{id,dimensions:[300,200]}]})
  const copy=await call('duplicate_app',{id,revision:layout.revision,name:'Second'})
  const grouped=await call('update_canvas',{revision:copy.revision,widgets:[{id,group:'Reports'},{id:'second',group:'Reports'}]})
  assert.deepEqual((await call('get_canvas')).canvas.widgets.map(w=>w.group),['Reports','Reports'])
  await assert.rejects(call('update_canvas',{revision:grouped.revision,widgets:[{id,group:'bad\nname'}]}))
  assert.equal((await call('get_state',{id:'second'})).state.n,4)
  const board=JSON.parse(execFileSync(app,['--compile-workspace',root]))
  assert.equal(board.title,'Work')
  assert.deepEqual(board.widgets[0].dimensions,[300,200])
  assert.equal(board.widgets[0].position[0],22)
  assert.equal(board.widgets[0].detail.text,'Items: 9')
  await assert.rejects(call('delete_app',{id,revision:grouped.revision,confirm:false}))
  const removed=await call('delete_app',{id,revision:grouped.revision,confirm:true})
  assert.equal((await call('get_canvas')).canvas.widgets.length,1)
  assert.match(await readFile(join(root,'apps/sales/index.js'),'utf8'),/Sales/)
  const widget={id:'tile',title:'Hello',position:[0,0,0.5],preview:{text:'Hi'},detail:{text:'Hi'}}
  const added=await call('add_widget',{widget,revision:removed.revision})
  await call('update_widget',{revision:added.revision,id:'tile',patch:{title:'World'}})
  assert.equal((await call('get_canvas')).canvas.widgets.at(-1).title,'World')
})

test('guide covers the actual runtime UI namespace and uses the editor modifier lists',()=>{
  const guide=buildGuide(path=>readFileSync(new URL('../'+path,import.meta.url),'utf8'))
  const sdk=embedSdk(readFileSync(new URL('./sdk.js',import.meta.url),'utf8'))
  const render=Function(`${sdk}\nreturn renderPage`)()
  let names
  render(({ui})=>{names=Object.keys(ui);return ui.text("OK")},{
    state:{},event:"mount",update:page=>page,batch:page=>page
  })
  assert.deepEqual(Object.keys(guide.components).sort(),names.sort())
  const methods={...modifiers,...helperModifiers,page:pageModifiers}
  const docs=readFileSync(new URL('../docs/components/helpers.md',import.meta.url),'utf8').replaceAll('\r\n','\n')
  for(const [key,card] of Object.entries(guide.components)){
    if(helperModifiers[key]) assert.ok(docs.includes(card.source.trim()),`Regenerate docs for ${key}`)
    assert.ok(card.signature.startsWith(`ui.${key}(`))
    assert.deepEqual(card.modifiers.map(m=>m.name),methods[key])
    assert.ok(card.modifiers.every(m=>m.description && m.signature.startsWith(`.${m.name}(`)))
  }
  assert.ok(!guide.topics.actions.text.includes('function Budget'))
  assert.match(guide.topics.state.text,/function Budget/)
  assert.match(guide.topics.pages.text,/ui\.routes/)
})

test('the sortable MCP example moves a card into the empty column',async t=>{
  const {call}=await client(t,await workspace(t))
  const {source}=await call('describe_component',{name:'sortable'})
  const {id}=await call('create_app',{source,revision:1})
  const {widget}=await call('simulate_action',{id,action:'onMove:jobs:0:0:1:0'})
  assert.deepEqual(widget.state.lists.map(list=>list.items),[['Plan launch'],['Read brief']])
  const reordered=await call('simulate_action',{id,action:'onColumnMove:jobs:0:1'})
  assert.deepEqual(reordered.widget.state.lists.map(list=>list.id),['Done','Inbox'])
  const opened=await call('simulate_action',{id,action:'onItemClick:jobs:0:1'})
  assert.equal(opened.cardDialog.drawer[0].text,'Plan launch')
})

test('MCP finds native components and JavaScript helpers and validates every example',{timeout:60000},async t=>{
  const {call}=await client(t,await workspace(t),'--read-only')
  const {names}=await call('search_components')
  assert.deepEqual((await call('search_components',{query:'ui.Sortable'})).names,['sortable'])
  assert.ok((await call('search_components',{query:'money'})).names.includes('toCents'))
  assert.ok((await call('search_components',{query:'retry'})).names.includes('queryView'))
  for(const key of ['page',...Object.keys(modifiers),...Object.keys(helperModifiers)]){
    assert.ok(names.includes(key),key)
    const card=await call('describe_component',{name:key})
    assert.deepEqual(await call('get_guide',{topic:'ui.'+key}),card)
    if(modifiers[key]) assert.deepEqual(card.modifiers.map(m=>m.name),modifiers[key],key)
    assert.equal(card.signature.startsWith(`ui.${key}(`),true,key)
    try { await call('validate_app',{source:card.source}) }
    catch(error){ throw Error(`${key}: ${error.message}`,{cause:error}) }
  }
  const sortable=await call('describe_component',{name:'ui.Sortable'})
  assert.deepEqual(await call('get_guide',{topic:'ui.sortable'}),sortable)
  assert.match(sortable.source,/\.onMove\(/)
  assert.match(sortable.behavior,/cross-column/)
})

async function nativeExample(t,name){
  const root=await workspace(t)
  const {call}=await client(t,root)
  const topic=`ui.${name}`
  assert.ok((await call('search_components',{query:topic})).names.includes(name))
  const card=await call('describe_component',{name})
  assert.deepEqual(await call('get_guide',{topic}),card)
  assert.deepEqual(JSON.parse(execFileSync(app,['guide',topic,'--json'],{cwd:root})),card)
  const {id,revision}=await call('create_app',{revision:1,source:card.source})
  const render=async()=> (await call('render_app',{id})).widget
  // These gallery examples return a single builder. Extend it before the defaults export.
  async function withHandler(handler,initial){
    const source=card.source.replace(/;?(\s*}\s*export const defaults\s*=\s*{)/,
      `${handler}$1"seen":${JSON.stringify(initial)},`)
    assert.notEqual(source,card.source)
    await call('validate_app',{id,source})
    await call('update_app',{id,revision,source})
    return render()
  }
  async function simulate(widget,action,state){
    const result=await call('simulate_action',{id,action,state})
    assert.deepEqual((await call('get_state',{id})).state,widget.state)
    return result.widget.state
  }
  return {widget:await render(),withHandler,simulate}
}

test('MCP button example runs its click callback',async t=>{
  const {widget,simulate}=await nativeExample(t,'button')
  const result=await simulate(widget,widget.detail.onClick.script)
  assert.equal(result.clicks,widget.state.clicks+1)
})

test('MCP slider example mounts automatically and an explicit change sees the updated binding',async t=>{
  const {widget,withHandler,simulate}=await nativeExample(t,'slider')
  assert.equal(widget.detail.slider,'value')
  assert.equal(widget.state.value,65)
  assert.equal(widget.detail.onChange.script,'mount')
  const level=await withHandler('.key("level").onChange(()=>state.seen=state.value)',0)
  const action=level.detail.onChange.script
  assert.equal(action,'onChange:level')
  const result=await simulate(level,action,{value:70})
  assert.equal(result.seen,70)
})

test('MCP Kanban example supplies the clicked task and zero-based index',async t=>{
  const {widget,withHandler,simulate}=await nativeExample(t,'kanban')
  const board=await withHandler('.key("board").onCardClick((task,index)=>state.seen=task.id+":"+index)','')
  const result=await simulate(board,board.detail.onCardClick.script+':1')
  assert.equal(result.seen,widget.state.tasks[1].id+':1')
})

test('validation explains binding and layout errors and uses measured toolbar widths',async t=>{
  const {call}=await client(t,await workspace(t))
  const page=body=>`export default function Example({ui}){return ${body}}`
  for(const [body,pattern] of [
    ['ui.input("missing")',/string binding/],
    ['ui.text("test").align("right")',/start, center or end/],
    ['ui.grid(ui.text("test")).columns(7)',/columns/],
    ['ui.column(ui.text("test")).gap(99)',/gap/]
  ]) await assert.rejects(call('validate_app',{source:page(body)}),pattern)
  const {id}=await call('create_app',{revision:1,source:page(`ui.page().title("Work").detail(ui.column(
    ui.text("Work").size("title"),
    ui.toolbar(ui.badge("Open"),ui.button("Add").onClick(()=>{})).minWidth(200),
    ui.card(ui.formGrid(ui.text("A"),ui.text("B")).minWidth(180)).pad(24)))`)})
  const {warnings,hints}=await call('inspect_layout',{id,width:420})
  assert.ok(Array.isArray(hints))
  assert.ok(warnings.some(w=>w.includes('already shows its title')))
  assert.ok(hints.some(w=>w.includes('grid may wrap')))
  assert.ok(!warnings.some(w=>w.includes('row may wrap')))
})

test('layout hints use the measured top of the earliest collection',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Orders({ui}){
    return ui.column(ui.text("Title").color("#ffffff"),ui.sticky(ui.text("Inbox"),ui.text("Thread")).height(140).show("early"),
      ui.chart([2,3]).height(380),ui.chart([2,3]).height(380),
      ui.table([["Order"],["Pine"]]).key("orders"))
  }
export const defaults = {"early":0}`
  const {id,revision}=await call('create_app',{source,revision:1})
  const below=async height=>(await call('audit_app',{id,width:390,height})).hints.some(h=>h.includes('below the initial viewport'))
  const {hints}=await call('audit_app',{id,width:390,height:480})
  assert.ok(hints.some(h=>h.includes("default light background")))
  assert.ok(!hints.some(h=>h.includes("default dark background")))
  assert.equal(await below(480),true)
  assert.equal(await below(1200),false)
  await call('update_state',{id,state:{early:1},revision})
  assert.equal(await below(480),false)
})

test('responsive summaries reveal records on phones and preserve the wide view',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Orders({ui}){
    return ui.column(ui.accordion(ui.chart([1,2]).height(620)).label("Summary").bind("open").breakpoint(600),
      ui.table([["Order"],["Pine"]]))
  }
export const defaults = {"open":0}`
  const {id,revision}=await call("create_app",{source,revision:1})
  const below=async width=>(await call("audit_app",{id,width,height:480})).hints.some(h=>h.includes("below the initial viewport"))
  assert.equal(await below(390),false)
  assert.equal(await below(1080),true)
  assert.equal((await call("get_state",{id})).state.open,0)
  await call("update_state",{id,revision,state:{open:1}})
  assert.equal(await below(390),true)
})

test('responsive layout audits follow the visible pane and explicit grid counts',async t=>{
  const {call}=await client(t,await workspace(t))
  const source=`export default function Directory({ui,state}){
    return ui.masterDetail(ui.grid(ui.text("A"),ui.text("B")).columns({sm:1,md:2}).minWidth(220),
      ui.grid(ui.text("A"),ui.text("B")).columns({sm:2,md:2}).minWidth(220),
      "ratio").sidebarWidth(300).mobile("pane")
  }
export const defaults = {"ratio":0,"pane":0}`
  const {id,revision}=await call("create_app",{revision:1,source})
  const inspect=async width=>(await call("audit_app",{id,width})).warnings.filter(s=>s.includes("may wrap"))
  assert.deepEqual(await inspect(390),[])
  assert.deepEqual(await inspect(1280),[])
  await call("update_state",{id,state:{pane:1},revision})
  assert.match((await inspect(390))[0],/split\[1\].*grid may wrap/)
  for(const bad of ['{sm:0}','{md:3}','{sm:2,xl:4}','{sm:1,lg:7}'])
    await assert.rejects(call('validate_app',{id,source:source.replace('{sm:1,md:2}',bad)}))
  await assert.rejects(call('validate_app',{id,source:source.replace('.mobile("pane")','.mobile("ratio")')}),/separate numeric/)
})

test('standalone guide and MCP return the same topics, skill and component APIs',{timeout:30000},async t=>{
  const root=await workspace(t)
  const {call}=await client(t,root,'--read-only')
  const cli=(...args)=>execFileSync(app,['guide',...args],{
    cwd:root,env:{...process.env,PATH:''},encoding:'utf8',timeout:5000
  })
  const catalog=JSON.parse(cli('list','--json'))
  const guide=await call('get_guide')
  assert.deepEqual(guide.index,catalog.topics)
  assert.deepEqual(await call('get_guide',{topic:'list'}),catalog)
  assert.equal(cli('skill').trim(),guide.skill.trim())
  assert.equal(cli().trim(),JSON.parse(cli('--json')).text)
  const source=cli().match(/```js\n([\s\S]*?)```/)[1]
  await call('validate_app',{source})
  for(const {id,title,summary} of catalog.topics){
    assert.ok(title && summary)
    const topic=await call('get_guide',{topic:id})
    assert.equal(topic.title,title)
    assert.ok(topic.text.length>50)
  }
  assert.deepEqual(JSON.parse(cli('--json','database')),await call('get_guide',{topic:'Application tables'}))
  assert.match(cli('traps'),/revision|modifier/i)
  const button=await call('describe_component',{name:'button'})
  const kanban=await call('describe_component',{name:'kanban'})
  assert.deepEqual(await call('describe_component',{name:'ui.Kanban'}),kanban)
  await assert.rejects(call('describe_component',{name:'not-a-component'}),/search_components/)
  assert.deepEqual(JSON.parse(cli('ui.button','--json')),button)
  assert.deepEqual(await call('get_guide',{topic:'ui.button'}),button)
  assert.match(cli('ui.button'),/\.onClick\(action\)/)
  await call('validate_app',{source:button.source})
  assert.throws(()=>cli('missing','--json'),e=>e.status===2 && JSON.parse(e.stderr).error.includes('guide list'))
  await assert.rejects(call('get_guide',{topic:'missing'}),/Unknown topic/)
})

test('native authoring MCP: guide, components, migrations, read-only mode and scoped discovery',{timeout:30000},async t=>{
  const root=await workspace(t)
  const {call,request}=await client(t,root)
  const {resources}=await request('resources/list',{})
  assert.equal(resources[0].uri,'adria://authoring/skill')
  const {contents}=await request('resources/read',{uri:resources[0].uri})
  assert.match(contents[0].text,/validate_app/)
  const {revision}=await call('get_canvas')
  assert.match((await call('get_guide')).skill,/validate_app/)
  assert.match((await call('get_guide',{topic:'Application tables'})).text,/schema/)
  assert.ok((await call('search_components')).names.length>=113)
  assert.match((await call('describe_component',{name:'table'})).source,/table/)
  assert.ok((await call('list_examples')).names.includes('crm'))
  const crm=await call('get_example',{name:'crm'})
  const {id}=await call('create_app',{revision,...crm})
  const schema=await call('database_schema',{id})
  assert.ok(schema.runs.length && schema.tables.length)
  const file=join(root,'config.json')
  await writeFile(file,JSON.stringify({apps:{crm:{read:['api.test']}},api:{api:{test:{
    url:'https://example.org',headers:{Authorization:'SECRET'},inputSchema:{type:'object',properties:{q:{type:'string'}}}}}}}))
  const ro=await client(t,root,'--read-only','--tools',file)
  assert.ok(ro.tools.every(tool=>tool.annotations.readOnlyHint))
  assert.deepEqual((await ro.call('list_connections')).tools,[])
  const list=await ro.call('list_connections',{id})
  assert.equal(list.tools[0].path,'api.test')
  const detail=await ro.call('describe_tool',{id,path:'api.test'})
  assert.equal(detail.tool.input.properties.q.type,'string')
  assert.doesNotMatch(JSON.stringify({detail,list}),/SECRET/)
  await assert.rejects(ro.call('describe_tool',{path:'api.test'}))
})
