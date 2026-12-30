import test from 'node:test'
import assert from 'node:assert/strict'
import {execFile,execFileSync,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {app} from './native.mjs'
import {DatabaseSync} from 'node:sqlite'

function worker(t,file,env={}){
  // No Node, Go or npm packages on the runtime search path.
  const child=spawn(app,['--worker',file],{env:{...process.env,PATH:'',...env},stdio:['pipe','pipe','inherit']})
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  t.after(()=>child.stdin.end())
  return async request=>{
    child.stdin.write(JSON.stringify(request)+'\n')
    const {value}=await lines.next()
    assert.ok(value,'tools worker stopped')
    if(value.startsWith('!')) throw Error(value.slice(1))
    return value
  }
}

async function page(t,program,tools){
  const dir=await mkdtemp(join(tmpdir(),'adria-host-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const server=createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost')
    const tool=tools.find(t=>t.path===url.pathname.slice(1))
    let body=''
    for await(const chunk of req) body+=chunk
    res.end(JSON.stringify(await tool.call(body?JSON.parse(body):Object.fromEntries(url.searchParams),res)))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const file=join(dir,'tools.json')
  const config={api:{},apps:{sample:{read:[],write:[]}}}
  for(const {path,kind,inputSchema} of tools){
    const [service,name]=path.split('.')
    config.api[service]??={}
    config.api[service][name]={url:`http://127.0.0.1:${server.address().port}/${path}`,method:kind==='read'?'GET':'POST',inputSchema}
    config.apps.sample[kind].push(path)
  }
  await writeFile(file,JSON.stringify(config))
  const run=worker(t,file)
  return options=>run({id:'sample',action:'mount',widgets:[{id:'sample',program,state:{}}],...options})
}

test('opt-in cache survives a worker restart, isolates scopes and expires without leaking headers',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-cache-'))
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:3}))
  let calls=0,status=200
  const server=createServer((req,res)=>{
    res.writeHead(status)
    res.end(JSON.stringify({name:"Order "+ ++calls}))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const file=join(dir,"config.json")
  const config={api:{demo:{list:{url:`http://127.0.0.1:${server.address().port}/list`,headers:{Authorization:"{env:SECRET}"}}}},
    apps:{sample:{read:["demo.list"]}}}
  await writeFile(file,JSON.stringify(config))
  const program=`export default function Sample({ui,query,tools,state}){
    const list=query("private-key",()=>tools.demo.list(),{cacheFor:600})
    return ui.column(ui.text(list.data?.name??"Waiting"),ui.text(String(list.stale)),
      ui.text(list.error??"OK"),ui.button("Refresh").key("refresh").onClick(()=>list.refresh()))
  }`
  const request={cacheScope:"one",id:"sample",action:"mount",wait:true,widgets:[{id:"sample",program,state:{}}]}
  const start=(extra={})=>worker(t,file,{HOME:dir,USERPROFILE:dir,ADRIA_QUERY_CACHE:"1",SECRET:"first-secret",...extra})
  assert.match(await start()(request),/Order 1/)
  const second=start()
  assert.match(await second(request),/Order 1/)
  assert.equal(calls,1)
  const db=new DatabaseSync(join(dir,".adria","query-cache.sqlite"))
  try{
    assert.doesNotMatch(JSON.stringify(db.prepare("select * from results").all()),/first-secret|private-key/)
  }finally{db.close()}
  status=503
  await second({...request,action:"onClick:refresh",wait:false})
  assert.match(await second(request),/Order 1.*true.*HTTP 503/)
  assert.match(await start()(request),/Order 1/)
  status=200
  const expire=new DatabaseSync(join(dir,".adria","query-cache.sqlite"))
  try{expire.exec("UPDATE results SET expires=0")}finally{expire.close()}
  assert.match(await start()(request),/Order 3/)
  assert.match(await start()({...request,cacheScope:"two"}),/Order 4/)
  assert.match(await start({SECRET:"changed"})(request),/Order 5/)
  assert.match(await start({ADRIA_QUERY_CACHE:"0"})(request),/Order 6/)
  assert.match(await start()({...request,widgets:[{id:"sample",program:program+" ",state:{}}]}),/Order 7/)
  status=403
  const denied=start()
  assert.match(await denied(request),/Order 3/)
  await denied({...request,action:"onClick:refresh",wait:false})
  assert.match(await denied(request),/Waiting.*false.*HTTP 403/)
  assert.match(await start()(request),/Waiting.*HTTP 403/)
  config.apps.sample.read=[]
  await writeFile(file,JSON.stringify(config))
  await assert.rejects(start()(request),/no tool grants/)
  assert.equal(calls,9)
})

test('saved workspace reopens with fresh cached reads and uncached reads still run',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-saved-query-'))
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:3}))
  const calls={cached:0,live:0}
  const server=createServer((req,res)=>{
    const key=req.url.slice(1)
    res.end(JSON.stringify(key+" "+ ++calls[key]))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const file=join(dir,"config.json"),root=join(dir,"workspace"),source=join(dir,"sample.js")
  const url=`http://127.0.0.1:${server.address().port}/`
  await writeFile(file,JSON.stringify({api:{demo:{cached:{url:url+"cached"},live:{url:url+"live"}}},
    apps:{sample:{read:["demo.cached","demo.live"]}}}))
  await writeFile(source,`export default function Sample({ui,query,tools}){
    const a=query("a",()=>tools.demo.cached(),{cacheFor:300})
    const b=query("b",()=>tools.demo.live())
    return ui.column(ui.text(a.data??"Loading"),ui.text(b.data??"Loading"))
  }`)
  const invoke=async(...args)=>(await promisify(execFile)(app,["--tools",file,...args],{
    env:{...process.env,HOME:dir,USERPROFILE:dir,ADRIA_QUERY_CACHE:"1"},timeout:10000
  })).stdout
  await invoke("--init-workspace",root,source)
  await invoke("--compile-workspace",root)
  const initial={...calls}
  const reopened=await invoke("--compile-workspace",root)
  assert.ok(initial.cached>0 && initial.live>0)
  assert.equal(calls.cached,initial.cached)
  assert.equal(calls.live,initial.live+1)
  assert.ok(reopened.includes("cached "+initial.cached) && reopened.includes("live "+calls.live))
})

test('a throttled related read preserves cursor results and suppresses immediate retries',async t=>{
  const cursors=[]
  let attempts=0
  const run=await page(t,`export default function Sample({ui,tools,query}){
    const list=query("list",async()=>{
      const first=await tools.demo.list()
      const next=await tools.demo.list({cursor:first.next})
      return first.name+" "+next.name
    })
    const info=query("info",()=>tools.demo.info())
    return ui.column(ui.text(list.data??"pending"),ui.text(String(info.error??"pending")),
      ui.button("Retry").key("retry").onClick(()=>info.refresh()))
  }`,[{path:"demo.list",kind:"read",call:({cursor})=>{
    cursors.push(cursor)
    return cursor?{name:"Second"}:{name:"First",next:"α +/="}
  }},{path:"demo.info",kind:"read",call:(_,res)=>{
    attempts++
    res.writeHead(429,{"Retry-After":"120"})
    return {}
  }}])
  assert.match(await run({wait:true}),/First Second.*429: retry in 120s/)
  await run({action:"onClick:retry"})
  assert.match(await run({wait:true}),/First Second.*429/)
  assert.deepEqual(cursors,[undefined,"α +/="])
  assert.equal(attempts,1)
})

test('custom list updates require confirmation and keep original record IDs',async t=>{
  const calls=[]
  const program=`export default function Sample({ui,tools,state}) {
    return ui.scroll(["open","done"].map(id=>ui.sortable(state[id],row=>ui.text(row.title))
      .virtual(["title"]).group("work").id(id).onMove(async ({item,source,target,from,to})=>{
        ui.moveItem(state[source],from,state[target],to)
        if(source!==target) await tools.demo.update({id:item.id,stateId:target})
      }))).horizontal().confirmMove("Update issue?").key("issues")
  }`
  const run=await page(t,program,[{path:'demo.update',kind:'write',call:body=>{calls.push(body);return {ok:true}}}])
  const state={open:[{id:'opaque:α',title:'Fix login'}],done:[]}
  const request={widgets:[{id:'sample',program,state}],action:'onMove:issues:0:0:1:0'}
  await assert.rejects(run(request),/confirmed/)
  assert.deepEqual(calls,[])
  const moved=JSON.parse(await run({...request,confirmed:true})).patches[0].state
  assert.deepEqual(calls,[{id:'opaque:α',stateId:'done'}])
  assert.deepEqual(moved.done,state.open)
})

test('a Kanban status write needs confirmation and skips same-column reorders',async t=>{
  const calls=[]
  const program=`export default function Sample({ui,tools,state}) {
    return ui.kanban("tasks").bind("columns").key("issues").confirmMove("Update issue?")
      .onCardMove(async ({task,fromColumn,toColumn})=>{
        if(fromColumn!==toColumn) await tools.demo.update({id:task.id,stateId:toColumn})
      }).onChange(()=>state.changes++)
  }`
  const run=await page(t,program,[{path:'demo.update',kind:'write',call:body=>{calls.push(body);return {ok:true}}}])
  const state={changes:0,columns:[{id:'a',name:'Open'},{id:'b',name:'Review'}],
    tasks:[{id:'issue:1',name:'Fix login',column:'a'},{id:'issue:2',name:'Test login',column:'a'}]}
  const widgets=[{id:'sample',program,state}]
  const request={widgets,action:'onCardMove:issues:0:0:1:0'}
  await assert.rejects(run(request),/confirmed/)
  assert.deepEqual(calls,[])
  const moved=JSON.parse(await run({...request,confirmed:true})).patches[0].state
  assert.deepEqual(calls,[{id:'issue:1',stateId:'b'}])
  assert.equal(moved.tasks[1].column,'b')
  assert.equal(moved.changes,1)
  await run({widgets,action:'onCardMove:issues:0:0:0:1'})
  assert.equal(calls.length,1)
})

test('tool-backed Kanban details use the clicked task without fetching again',async t=>{
  let calls=0
  const program=`export default function Sample({ui,tools,query,literal}) {
    query("issues",()=>tools.demo.list())
    return ui.kanban("tasks").bind("columns").key("issues").onCardClick(task =>
      ui.dialog(ui.text(literal(task.owner))).title(literal(task.name)).secondary("Close"))
  }`
  const run=await page(t,program,[{path:'demo.list',kind:'read',call:()=>{calls++;return []}}])
  const state={columns:[{id:'a',name:'Open'}],tasks:[{id:'t',name:'Fix login',owner:'Sam',column:'a'}]}
  const widgets=[{id:'sample',program,state}]
  await run({widgets,wait:true})
  const reply=await run({widgets,action:'onCardClick:issues:0'})
  const result=JSON.parse(reply.slice(reply.indexOf('{')))
  assert.equal(result.cardDialog.dialog[0].text,'Sam')
  assert.equal(calls,1)
})

test('a connected page can schedule a refresh without discarding fresh rows',async t=>{
  let calls=0
  const run=await page(t,`export default function Sample({ui,tools,query}) {
    const entry=query("data",()=>tools.demo.list(),{every:60,notify:true})
    return ui.text(entry.data?.name??"Loading")
  }`,[{path:'demo.list',kind:'read',call:()=>({name:'Row '+ ++calls})}])
  assert.match(await run({wait:true}),/Row 1/)
  assert.match(await run({}),/^\^(60|59):.*Row 1/)
  assert.equal(calls,1)
})

test('background cron only loads scheduled reads and shares results with the foreground',async t=>{
  const calls=[]
  const run=await page(t,`export default function Sample({ui,tools,query}) {
    const rows=query("jobs",()=>tools.demo.list(),{cron:"*/5 * * * *",notify:true})
    query("detail",()=>tools.demo.detail(),{every:30})
    return ui.text(rows.data?.name??"Loading")
  }`,['list','detail'].map(name=>({path:'demo.'+name,kind:'read',call:()=>{
    calls.push(name)
    return {name:'Result '+name}
  }})))
  await assert.rejects(run({background:true,confirmed:true}),/read-only/)
  assert.match(await run({defer:true}),/^\*~/)
  assert.deepEqual(calls,[])
  assert.match(await run({background:true}),/^\*~/)
  let result
  for(let n=0;n<50;n++){
    result=await run({background:true})
    if(!result.startsWith('*~')) break
  }
  assert.match(result,/^\*\^\d+:.*Result list/)
  assert.deepEqual(calls,['list'])
  assert.match(await run({wait:true}),/Result list/)
  assert.deepEqual(calls,['list','detail'])
})

test('invalid schedules fail before dispatch',async t=>{
  let calls=0
  const program=`export default function Sample({ui,tools,query,state}) {
    query("data",()=>tools.demo.list(),state)
    return ui.text("Invalid")
  }`
  const run=await page(t,program,[{path:'demo.list',kind:'read',call:()=>++calls}])
  for(const state of [{cron:"90 * * * *"},{cron:"* *"},{cron:"* * * * *",every:10},{background:true}]){
    await assert.rejects(run({widgets:[{id:'sample',program,state}]}),/cron|Background/)
  }
  assert.equal(calls,0)
})

test('queries compose async tools, discover paths and refresh explicitly',async t=>{
  const calls=[]
  const run=await page(t,`export default function Sample({ui,tools,query,search}) {
    const rows=query("records",async()=>{
      const [a,b]=await Promise.all([tools.demo["get-row"]({n:1}),tools.demo["get-row"]({n:2})])
      return [a,b]
    })
    return ui.column(ui.text(search({namespace:"demo"}).items[0]?.path??""),
      ui.button("Refresh").key("refresh").onClick(()=>rows.refresh()),
      ui.resourceTable(rows,[ui.tableColumn("name")]))
  }`,[{path:'demo.get-row',kind:'read',call:async({n})=>{
    calls.push(Number(n))
    return {name:'Row '+n}
  }}])
  assert.match(await run({defer:true}),/^~.*skeleton/)
  assert.deepEqual(calls,[])
  const result=await run({wait:true})
  assert.match(result,/Row 1.*Row 2/)
  assert.equal(JSON.parse(result).patches[0].detail.column[0].text,'tools.demo["get-row"]')
  await run({})
  assert.deepEqual([...calls].sort(),[1,2])
  assert.match(await run({action:'onClick:refresh'}),/^~/)
  await run({wait:true})
  assert.deepEqual([...calls].sort(),[1,1,2,2])
})

for(const phase of ["headers","body","events"]) test(`abandoned reads close HTTP during ${phase} and skip queued loaders`,{timeout:9000},async t=>{
  const started=Promise.withResolvers(),closed=Promise.withResolvers()
  const calls=[]
  const program=`export default function Sample({ui,query,tools,state}){
    if(state.next) return ui.text(query("next",()=>tools.demo.next()).data??"Loading")
    query("slow",()=>tools.demo.slow())
    for(let i=0;i<7;i++) query("queued"+i,()=>tools.demo.queued())
    return ui.text("Working")
  }`
  const run=await page(t,program,[
    {path:"demo.slow",kind:"read",call:async(_,res)=>{
      calls.push("slow")
      if(phase==="body") res.write('{"name":')
      if(phase==="events"){
        res.writeHead(200,{"content-type":"text/event-stream"})
        res.write(": waiting\n\n")
      }
      res.once("close",()=>closed.resolve())
      started.resolve()
      await closed.promise
      return "Obsolete"
    }},
    {path:"demo.queued",kind:"read",call:()=>{calls.push("queued");return "Never"}},
    {path:"demo.next",kind:"read",call:()=>{calls.push("next");return "Current"}}
  ])
  assert.match(await run({}),/Working/)
  await started.promise
  const result=await run({wait:true,widgets:[{id:"sample",state:{next:1},program:phase==="body"?program+" ":program}]})
  await closed.promise
  assert.match(result,/Current/)
  assert.deepEqual(calls,["slow","next"])
})

test('an abandoned pending query cannot overwrite a replacement with the same key',{timeout:12000},async t=>{
  const started=Promise.withResolvers(),release=Promise.withResolvers()
  let calls=0
  const program=`export default function Sample({ui,query,tools,state}){
    if(!state.show) return ui.text("Hidden")
    const info=query("current",()=>tools.demo.lookup({id:state.show}))
    return ui.text(info.data??"Waiting")
  }`
  const run=await page(t,program,[{path:'demo.lookup',kind:'read',call:async({id})=>{
    calls++
    started.resolve()
    await release.promise
    return "Record "+id
  }}])
  const show=(show,wait=false)=>run({wait,widgets:[{id:'sample',program,state:{show}}]})
  try{
    assert.match(await show(1),/Waiting/)
    await started.promise
    assert.match(await show(0),/Hidden/)
  }finally{release.resolve()}
  assert.match(await show(2,true),/Record 2/)
  assert.equal(calls,2)
})

test('two services resolve a related read and rejected writes roll back a local move',async t=>{
  const writes=[]
  const program=`export default function Sample({ui,query,tools,state}){
    const data=query("orders",async()=>{
      const order=await tools.sales.order()
      const owner=await tools.people.find({id:order.owner})
      return owner.name
    })
    return ui.column(ui.text(data.data??"Loading"),
      ui.button("Move").key("move").confirm("Move?").onClick(async()=>{
        const old=state.stage
        state.stage="Done"
        try{await tools.sales.move({id:state.id,version:state.version})}
        catch(e){state.stage=old;state.error=String(e)}
      }))
  }`
  const run=await page(t,program,[
    {path:"sales.order",kind:"read",call:()=>({owner:"α/1"})},
    {path:"people.find",kind:"read",call:({id})=>({name:id==="α/1"?"Lee":"Unknown"})},
    {path:"sales.move",kind:"write",inputSchema:{type:"object",required:["version"],properties:{version:{type:"integer"}}},
      call:(body,res)=>{writes.push(body);res.writeHead(409);return {}}}
  ])
  const request=version=>({widgets:[{id:"sample",program,state:{id:"order:1",version,stage:"Open",error:""}}]})
  assert.match(await run({...request(1),wait:true}),/Lee/)
  const move=async version=>{
    const input=request(version)
    const {patches}=JSON.parse(await run({...input,action:"onClick:move",confirmed:true}))
    return {...input.widgets[0].state,...patches[0].state}
  }
  const invalid=await move("old")
  assert.equal(invalid.stage,"Open")
  assert.match(invalid.error,/Invalid arguments/)
  assert.deepEqual(writes,[])
  const conflict=await move(1)
  assert.equal(conflict.stage,"Open")
  assert.match(conflict.error,/409/)
  assert.deepEqual(writes,[{id:"order:1",version:1}])
})

test('a slow query does not block input and a page cannot invoke native host operations',{timeout:12000},async t=>{
  const started=Promise.withResolvers(), release=Promise.withResolvers()
  t.after(()=>release.resolve())
  const run=await page(t,`export default function Sample({ui,tools,query,state}){
    const q=query("slow",()=>tools.demo.slow())
    return ui.column(ui.text(state.draft??"empty"),ui.text(q.data??"pending"),
      ui.button("Probe").key("probe").onClick(async()=>{await invokeTool("env","HOME")}))
  }`,[{path:'demo.slow',kind:'read',call:async()=>{
    started.resolve()
    await release.promise
    return 'finished'
  }}])
  assert.match(await run({}),/^~.*pending/)
  await started.promise
  try{
    assert.match(await run({}),/^~.*pending/)
    await assert.rejects(run({action:'onClick:probe'}),/not granted|not defined/)
  }finally{release.resolve()}
  assert.match(await run({wait:true}),/finished/)
})

test('background loaders can send a custom message once per completed load',async t=>{
  const run=await page(t,`export default function Sample({ui,tools,query,notify}) {
    const result=query("alerts",async()=>{
      const data=await tools.demo.list()
      if(data.count>0) notify("Inbox",data.count+" new")
      return data
    },{every:60,background:true})
    return ui.text(result.data?"Ready":"Loading")
  }`,[{path:'demo.list',kind:'read',call:()=>({count:2})}])
  assert.match(await run({background:true}),/^\*~/)
  let result
  for(let i=0;i<50;i++){
    result=await run({background:true})
    if(!result.startsWith('*~')) break
  }
  assert.equal(JSON.parse(result.slice(result.indexOf('{'))).notification,'Inbox: 2 new')
  assert.doesNotMatch(await run({background:true}),/Inbox: 2 new/)
})

test('connected SQLite replay keeps the catalog timestamp across VM runs',async t=>{
  const run=await page(t,`export default function Sample({ui}){
// @adria-page migrations/20261010000000_records auto
function Up(){}
// @adria-main
    return ui.text(new Date().toISOString()+" "+Date.now())
  }`,[{path:"demo.list",kind:"read",call:()=>[]}])
  const query=JSON.parse((await run({answers:[]})).slice(1))
  assert.ok(Number.isSafeInteger(query.now))
  query.now=1700000000000
  const value={runs:[{filename:"20261010000000_records.js"}],tables:[]}
  assert.match(await run({answers:[{query,value}]}),/2023-11-14T22:13:20.000Z 1700000000000/)
})

test('a loaded record can change the SQLite reads on the same mount',async t=>{
  let calls=0
  const run=await page(t,`export default function Sample({ui,tools,db,query}){
// @adria-page migrations/20261010000000_records auto
function Up(){}
// @adria-main
    const selected=query("selected",()=>tools.demo.list()).data??""
    const notes=db.table("records").where("owner",selected).get()
    return ui.text(notes[0]?.name??"No notes")
  }`,[{path:"demo.list",kind:"read",call:()=>{calls++;return "owner / α"}}])
  const answers=[{query:{op:"catalog"},value:{runs:[{filename:"20261010000000_records.js"}],
    tables:[{name:"records",definition:'{"owner":{"type":"string"},"name":{"type":"string"}}'}]}}]
  for(const owner of ["","owner / α"]){
    const reply=await run({wait:true,live:true,answers})
    assert.match(reply,/^@/)
    const query=JSON.parse(reply.slice(1))
    assert.equal(query.where.owner,owner)
    answers.push({query,value:[{name:owner?"Correct":"Wrong"}]})
  }
  assert.match(await run({wait:true,answers}),/Correct/)
  assert.equal(calls,1)
})

test('confirmed actions resume once across database replay; loaders cannot write',async t=>{
  let count=0
  const tools=[{path:'demo.send',kind:'write',call:async()=>++count}]
  const run=await page(t,`export default function Sample({ui,tools,state,db,notify}) {
// @adria-page migrations/20261010000000_records auto
function Up(){}
// @adria-main
    return ui.button("Send").key("send").confirm("Send?").onClick(async()=>{
      state.sent=await tools.demo.send({})
      notify("Sent")
      db.table("records").get()
    })
  }`,tools)
  const catalog={query:{op:'catalog'},value:{runs:[{filename:'20261010000000_records.js'}],
    tables:[{name:'records',definition:'{"id":{"type":"integer"}}'}]}}
  const click={action:'onClick:send',answers:[catalog]}
  await assert.rejects(run(click),/confirmed/)
  assert.equal(count,0)
  click.confirmed=true
  assert.match(await run({...click,answers:[]}),/^@.*catalog/)
  const reply=await run(click)
  assert.match(reply,/^@/)
  assert.doesNotMatch(reply,/notification/)
  const finished=JSON.parse(await run({...click,answers:[catalog,{query:JSON.parse(reply.slice(1)),value:[]}]}))
  assert.equal(finished.notification,'Sent')
  assert.equal(finished.patches[0].state.sent,1)
  const load=await page(t,`export default function Sample({ui,tools,query}) {
    return ui.resourceTable(query("send",()=>tools.demo.send({})),[])
  }`,tools)
  assert.match(await load({wait:true}),/confirmed/)
  assert.equal(count,1)
})

test('expired remote MCP sessions retry a verified read once and never replay writes',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-session-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  let sessions=0,mode='recover'
  const calls=[]
  const server=createServer(async(req,res)=>{
    let body=''
    for await(const chunk of req) body+=chunk
    const {id,method,params}=JSON.parse(body)
    if(!id){res.writeHead(202);return res.end()}
    let result
    if(method==='initialize'){
      res.setHeader('Mcp-Session-Id',String(++sessions))
      result={protocolVersion:params.protocolVersion,capabilities:{tools:{}}}
    }else if(method==='tools/list'){
      result={tools:['list','send'].map(name=>({name,inputSchema:{type:'object'},
        annotations:{readOnlyHint:name==='list' && !(mode==='changed' && sessions===2)}}))}
    }else{
      calls.push([params.name,req.headers['mcp-session-id']])
      if(mode!=='recover' || sessions===1){res.writeHead(404);return res.end()}
      result={structuredContent:{name:'Recovered'}}
    }
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify({jsonrpc:'2.0',id,result}))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const file=join(dir,'tools.json')
  await writeFile(file,JSON.stringify({
    mcp:{servers:{demo:{type:'remote',url:`http://127.0.0.1:${server.address().port}/mcp`,oauth:false}}},
    apps:{sample:{read:['demo.list'],write:['demo.send']}}
  }))
  const read=`export default function Sample({ui,tools,query}){
    const rows=query("list",()=>tools.demo.list({}))
    return ui.text(rows.error??rows.data?.name??"Loading")
  }`
  const send=`export default function Sample({ui,tools}){
    return ui.button("Send").key("send").confirm("Send?").onClick(async()=>{await tools.demo.send({})})
  }`
  const run=(program=read,options={})=>worker(t,file)({id:'sample',action:'mount',wait:true,
    widgets:[{id:'sample',program,state:{}}],...options})
  assert.match(await run(),/Recovered/)
  assert.deepEqual(calls.splice(0),[['list','1'],['list','2']])
  sessions=0
  mode='changed'
  assert.match(await run(),/needs a write grant/)
  assert.deepEqual(calls.splice(0),[['list','1']])
  sessions=0
  mode='expired'
  assert.match(await run(),/session expired/)
  assert.deepEqual(calls.splice(0),[['list','1'],['list','2']])
  await assert.rejects(run(send,{action:'onClick:send',confirmed:true}),/session expired/)
  assert.deepEqual(calls,[['send','3']])
})

test('desktop compiles a page through a real stdio MCP transport',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-mcp-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await writeFile(join(dir,'server.mjs'),`
    import {createInterface} from 'node:readline'
    for await(const line of createInterface({input:process.stdin})){
      const {id,method,params}=JSON.parse(line)
      if(id==null) continue
      const result=method==='initialize'?{protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'test',version:'1'}}:
        method==='tools/list'?{tools:[{name:'list',annotations:{readOnlyHint:true},inputSchema:{type:'object'}},
          {name:'send',inputSchema:{type:'object'}}]}:
        {content:[{type:'text',text:'[{"name":"Ada"}]'}]}
      console.log(JSON.stringify({jsonrpc:'2.0',id,result}))
    }`)
  await writeFile(join(dir,'config.json'),JSON.stringify({
    mcp:{servers:{demo:{type:'local',command:[process.execPath,'server.mjs']}}},
    apps:{sample:{read:['demo.list']}}
  }))
  await writeFile(join(dir,'sample.js'),`export default function Sample({ui,query,tools}) {
    return ui.resourceTable(query("rows",()=>tools.demo.list({})),[ui.tableColumn("name")])
  }`)
  const board=execFileSync(app,['--tools','config.json','--compile-page','sample.js'],{cwd:dir,env:{...process.env,PATH:''},encoding:'utf8',timeout:10000})
  assert.equal(JSON.parse(board).widgets[0].detail.table[1][0],'Ada')
  const manage=(op,options={})=>JSON.parse(execFileSync(app,['--manage','config.json',
    JSON.stringify({name:'demo',op,...options})],{cwd:dir,timeout:10000}))
  const legacy=manage('connect')
  assert.equal(legacy.rows[0].access,'custom')
  assert.deepEqual(legacy.active,['sample'])
  assert.ok(manage('remove').ok)
  assert.ok(manage('add',{kind:'local',address:JSON.stringify([process.execPath,'server.mjs'])}).ok)
  const connected=manage('connect')
  assert.ok(connected.active.includes('*'),JSON.stringify(connected))
  assert.deepEqual(connected.rows[0].read,['list'])
  assert.deepEqual(connected.rows[0].write,['send'])
  const available=()=>JSON.parse(execFileSync(app,['--tools','config.json','--compile-page','future.js'],
    {cwd:dir,timeout:10000})).widgets[0].detail.text
  await writeFile(join(dir,'future.js'),`export default function Future({ui,tools}) {
    return ui.text(tools?.demo?.list?"allowed":"blocked")
  }`)
  assert.equal(available(),'allowed')
  assert.ok(manage('scope',{access:'selected',selected:['sample']}).ok)
  assert.equal(available(),'blocked')
  assert.equal(manage('grant',{app:'future',access:'read',tool:'list'}).ok,false)
  assert.deepEqual(manage('scope',{access:'selected',selected:[]}).active,[])
  assert.ok(manage('scope',{access:'all'}).ok)
  assert.equal(available(),'allowed')
  assert.ok(manage('grant',{app:'future',access:'off',tool:'list'}).ok)
  assert.equal(available(),'blocked')
  assert.ok(manage('remove').ok)
  assert.ok(manage('add',{kind:'local',address:JSON.stringify([process.execPath,'server.mjs']),access:'selected'}).ok)
  assert.deepEqual(manage('connect').active,[])
  assert.deepEqual(manage('scope',{access:'selected',selected:['sample','future']}).active,['future','sample'])
  assert.equal(available(),'allowed')
})

test('REST grants validate arguments, keep headers private and report failures',async t=>{
  const requests=[]
  const server=createServer((req,res)=>{
    requests.push([req.url,req.headers.authorization])
    res.end('{"title":"Invoice"}')
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const dir=await mkdtemp(join(tmpdir(),'adria-rest-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,'config.json')
  const url=`http://127.0.0.1:${server.address().port}/orders`
  await writeFile(file,JSON.stringify({
    api:{store:{get:{url,description:'Lookup invoice',headers:{Authorization:'private-value'},
      inputSchema:{type:'object',properties:{id:{type:'integer'}},required:['id']}},
      secret:{url}}},
    apps:{sample:{read:['store.get']}}
  }))
  const run=worker(t,file)
  const discover={id:'sample',action:'mount',widgets:[{id:'sample',state:{},
    program:`export default function Sample({ui,search}) {
      return ui.text(search("invoice").items[0]?.path??"Loading")
    }`}]}
  assert.match(await run({...discover,defer:true}),/^~.*Loading/)
  assert.match(await run(discover),/tools.store.get/)
  const render=(id,options={})=>run({id:'sample',action:'mount',widgets:[{id:'sample',state:{id},
    program:`export default function Sample({ui,query,tools,state}) {
      const row=query("order-"+state.id,()=>tools.store.get({id:state.id}))
      return ui.text(row.error??row.data?.title??"Loading")
    }`}],...options})
  assert.doesNotMatch(await render(1,{catalog:true}),/private-value|secret/)
  assert.match(await render('bad',{wait:true}),/Invalid arguments/)
  assert.match(await render(1),/^~.*Loading/)
  assert.match(await render(1,{wait:true}),/Invoice/)
  assert.deepEqual(requests,[['/orders?id=1','private-value']])
})

test('Learn showcase waits for submit and displays copyable article URLs',async t=>{
  const {widgets:[learn]}=JSON.parse(execFileSync(app,['--compile-page','examples/learn.js']))
  assert.match(JSON.stringify(learn.preview),/"badge":"MCP"/)
  // The worker sends only changed fields; request a fresh preview.
  delete learn.preview
  const builtIn=worker(t,'--learn')
  const request={id:'learn',action:'mount',widgets:[learn]}
  assert.match(await builtIn({...request,defer:true}),/"badge":"MCP"/)

  // Exercise the page against a local fixture so tests never contact Microsoft.
  const queries=[]
  const url='https://learn.microsoft.com/dotnet/'
  const server=createServer((req,res)=>{
    queries.push(new URL(req.url,'http://localhost').searchParams.get('query'))
    res.end(JSON.stringify({results:[{title:'.NET guide',contentUrl:url,content:'# Heading\nRead [this guide](https://example.org).'}]}))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>server.close())
  const dir=await mkdtemp(join(tmpdir(),'adria-learn-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const file=join(dir,'tools.json')
  await writeFile(file,JSON.stringify({
    api:{learn:{microsoft_docs_search:{url:`http://127.0.0.1:${server.address().port}/search`}}},
    apps:{learn:{read:['learn.microsoft_docs_search']}}
  }))
  const run=worker(t,file)
  learn.state.search='Kubernetes node pools'
  await run({...request,wait:true})
  assert.deepEqual(queries,[])
  const loading=await run({...request,action:'onClick:search-docs'})
  assert.match(loading,/^~.*Searching Microsoft Learn/)
  Object.assign(learn.state,JSON.parse(loading.slice(1)).patches[0].state)
  // The desktop starts a pending loader on its next nonblocking mount.
  assert.match(await run(request),/^~.*Searching Microsoft Learn/)
  const result=JSON.parse(await run({...request,wait:true})).patches[0]
  const [title,excerpt,button]=result.detail.column.at(-1).column[0].card
  assert.equal(title.text,'.NET guide')
  assert.equal(excerpt.text,'Read this guide.')
  const opened=JSON.parse(await run({...request,action:button.onClick.script})).patches[0]
  assert.equal(opened.state.source,url)
  assert.ok(opened.detail.column.some(node=>node.input==='source' && node.copyable))
  assert.deepEqual(queries,['Kubernetes node pools'])
})
