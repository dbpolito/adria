import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {createInterface} from 'node:readline'
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {app,run} from './native.mjs'
import {adria} from '../api/client.ts'
import {checkLedger,checkScene,checkWorker,permission,scenarios,transaction,writeFixture} from './behavior-fixtures.mjs'
import {pageSource} from './page-source.mjs'

async function launch(t,setup){
  const dir=await mkdtemp(join(tmpdir(),'adria-server-'))
  const root=join(dir,'test.workspace')
  const env={...process.env,HOME:dir,USERPROFILE:dir}
  const {page,flags=[]}=setup?await setup(dir):{page:'examples/counter.js'}
  execFileSync(app,[...flags,'--init-workspace',root,...[page].flat()],{env})
  const child=spawn(app,[...flags,'serve','--workspace',root,'--port','0'],{env,stdio:['ignore','pipe','inherit']})
  t.after(async()=>{
    if(child.exitCode===null && child.signalCode===null) await new Promise(resolve=>{child.once('exit',resolve);child.kill()})
    await rm(dir,{recursive:true,force:true,maxRetries:5})
  })
  const {value}=await createInterface({input:child.stdout})[Symbol.asyncIterator]().next()
  assert.ok(value,'server exited before listening')
  const link=new URL(value)
  const request=(path,token,data,extra={})=>fetch(link.origin+'/api/v1/'+path,{
    headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',...extra},
    method:data===undefined?'GET':'POST',body:JSON.stringify(data),signal:AbortSignal.timeout(10000)
  })
  return {request,link,root,env}
}

test('native worker returns the baseline tree and sparse callback patch',()=>checkWorker(run))

test('connected actions match native fixtures across stale requests and disk round trips',async t=>{
  const {request,link,root,env}=await launch(t,async dir=>{
    const page=await Promise.all(scenarios.map(s=>writeFixture(dir,s)))
    return {page}
  })
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const read=async()=> (await request('workspace',token)).json()
  const find=(board,id)=>board.widgets.find(w=>w.id===id)
  let current=await read()
  for(const scenario of scenarios){
    const {id,action,edit}=scenario
    checkScene(find(current.connected,id),scenario,false)
    const body={id,action,state:edit,revision:current.revision,confirmed:id==='entry'}
    if(id==='entry'){
      assert.equal((await request('actions',token,{...body,state:{name:{invalid:true}}})).status,422)
      for(const [override,message] of [[{state:{name:'  '}},'Required: name'],[{},'Confirm this action first.']]){
        const denied=await request('actions',token,{...body,confirmed:false,...override})
        assert.equal(denied.status,422)
        assert.equal((await denied.json()).error,message)
      }
      assert.deepEqual(await read(),current)
    }
    const reply=await request('actions',token,body)
    assert.equal(reply.status,200)
    current=await reply.json()
    checkScene(find(current.connected,id),scenario,true)
    assert.equal(current.revision,body.revision+1)
    assert.equal((await request('actions',token,body)).status,409)
    assert.equal((await read()).revision,current.revision)
  }
  const saved=JSON.parse(execFileSync(app,['--compile-workspace',root],{env}))
  for(const scenario of scenarios) checkScene(find(saved,scenario.id),scenario,true)
  const navigation=scenarios.find(s=>s.back)
  const back=await adria(link.origin,token).action({id:navigation.id,action:navigation.back,revision:current.revision})
  checkScene(find(back.connected,navigation.id),navigation,false)
})

test('baseline unconfirmed tool write leaves the service and disk unchanged',async t=>{
  const {id,initial,action}=permission
  const {request,link,root,env}=await launch(t,async dir=>{
    const page=await writeFixture(dir,permission),config=join(dir,'tools.json')
    await writeFile(config,JSON.stringify({
      api:{demo:{send:{url:'http://127.0.0.1:1/send',method:'POST'}}},
      apps:{[id]:{write:['demo.send']}}
    }))
    return {page,flags:['--tools',config]}
  })
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const client=adria(link.origin,token)
  const before=await client.workspace()
  await assert.rejects(client.action({id,action,revision:before.revision}),/Writes require a confirmed/)
  assert.deepEqual(await client.workspace(),before)
  assert.deepEqual(JSON.parse(execFileSync(app,['--compile-workspace',root],{env})).widgets[0].state,initial)
})

test('connected client reloads after a lost write response without replaying the action',
  {skip:!process.env.ADRIA_CHROMIUM,timeout:30000},async t=>{
  const {chromium,expect}=await import('@playwright/test')
  const writes=[]
  const fixture=createServer((req,res)=>{
    writes.push([req.method,req.url])
    req.resume()
    res.writeHead(200,{'Content-Type':'application/json'})
    res.end('{"ok":true}')
  })
  fixture.listen(0,'127.0.0.1')
  await once(fixture,'listening')
  t.after(()=>fixture.close())
  const {link}=await launch(t,async dir=>{
    const page=await writeFixture(dir,{...permission,program:`export default function Permission({ui,state,tools}){
      return ui.button("Send "+state.count).key("send").confirm("Send?").onClick(async()=>{
        await tools.demo.send({})
        state.count++
      })
    }`})
    const config=join(dir,'tools.json')
    await writeFile(config,JSON.stringify({
      api:{demo:{send:{url:`http://127.0.0.1:${fixture.address().port}/send`,method:'POST'}}},
      apps:{[permission.id]:{write:['demo.send']}}
    }))
    return {page,flags:['--tools',config]}
  })
  const browser=await chromium.launch({executablePath:process.env.ADRIA_CHROMIUM,args:['--disable-gpu']})
  t.after(()=>browser.close())
  const page=await browser.newPage({reducedMotion:'reduce'})
  await page.clock.install()
  await page.goto(link.href)
  await page.waitForSelector('#server')
  const {width,height}=page.viewportSize()
  await page.mouse.click(width/2,height/2)
  const button=name=>page.getByRole('button',{name,exact:true}).first()
  await button('Send 0').evaluate(el=>el.click())
  const attempts=[]
  let committed
  await page.route('**/api/v1/actions',async route=>{
    attempts.push(route.request().postDataJSON())
    // Let the server finish the write, then lose only the reply to the browser.
    if(attempts.length===1) committed=await route.fetch()
    await route.abort('connectionreset')
  })
  const [recovered]=await Promise.all([
    page.waitForResponse('**/api/v1/workspace',{timeout:5000}),
    button('Confirm').evaluate(el=>el.click())
  ])
  const snapshot=await recovered.json()
  assert.equal(committed.status(),200)
  assert.equal(snapshot.revision,attempts[0].revision+1)
  assert.equal(snapshot.connected.widgets[0].state.count,1)
  await expect(button('Send 1')).toBeVisible()
  await page.clock.fastForward(10000)
  await expect(page.locator('#error')).toBeHidden()
  assert.deepEqual(attempts.map(a=>[a.action,a.confirmed]),[[permission.action,true]])
  assert.deepEqual(writes,[['POST','/send']])
})

test('baseline failed SQLite action rolls back before retry and reload',async t=>{
  const {id,action,commit}=transaction
  const {request,link,root,env}=await launch(t,async dir=>({page:await writeFixture(dir,transaction)}))
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const client=adria(link.origin,token)
  const before=await client.workspace()
  const reload=()=>JSON.parse(execFileSync(app,['--compile-workspace',root],{env})).widgets[0]
  checkLedger(before.connected.widgets[0],0)
  await assert.rejects(client.action({id,action,revision:before.revision}),/Ledger rejected/)
  assert.deepEqual(await client.workspace(),before)
  checkLedger(reload(),0)
  const saved=await client.action({id,action:commit,revision:before.revision})
  checkLedger(saved.connected.widgets[0],1)
  checkLedger(reload(),1)
})

test('headless workspace authenticates, streams changes, rejects stale actions and persists', {timeout:30000},async t=>{
  const {request,link,root,env}=await launch(t)
  const code=link.hash.slice(1)
  assert.equal((await request('workspace',code)).status,401)
  const {token}=await (await request('pair',code,{})).json()
  assert.ok(token)
  assert.equal((await request('pair',code,{})).status,401)
  assert.equal((await request('workspace',token,undefined,{Origin:'https://untrusted.invalid'})).status,403)
  const call=(path,data)=>request(path,token,data)
  const client=adria(link.origin,token)
  const pairing=await client.pairing({})
  assert.match(execFileSync(app,['--check-connection',`${link.origin}/#${pairing.code}`],{env,encoding:'utf8',timeout:10000}),/Connected at revision/)
  const {revision,connected}=await (await call('workspace')).json()
  assert.equal((await client.workspace()).revision,revision)
  const [widget]=connected.widgets
  const stream=(await call('events')).body.pipeThrough(new TextDecoderStream()).getReader()
  assert.match((await stream.read()).value,/data: /)
  const action=widget.detail.column[2].onClick.script
  assert.ok(action,JSON.stringify(widget.detail))
  const body={id:widget.id,revision,action}
  assert.equal((await call('actions',{...body,program:'untrusted'})).status,422)
  const next=await (await call('actions',body)).json()
  assert.equal(next.revision,revision+1,JSON.stringify(next.error))
  assert.equal(next.connected.widgets[0].state.count,1)
  assert.match((await stream.read()).value,new RegExp(`"revision":${next.revision}`))
  await stream.cancel()
  assert.equal((await call('actions',body)).status,409)
  const again=(await call('events')).body.getReader()
  assert.match(new TextDecoder().decode((await again.read()).value),new RegExp(`"revision":${next.revision}`))
  await again.cancel()
  assert.equal((await call('jobs',{paused:true})).status,200)
  assert.equal((await (await call('jobs')).json()).paused,true)
  assert.equal((await call('connections',{op:'add',kind:'local',address:'no'})).status,422)
  assert.equal(JSON.parse(execFileSync(app,['--compile-workspace',root],{env})).widgets[0].state.count,1)
})

test('connected canvas saves grouped positions in one revision or rejects the whole move',async t=>{
  const {request,link,root,env}=await launch(t,async()=>({page:['examples/counter.js','examples/settings.js']}))
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const client=adria(link.origin,token)
  const {revision,connected}=await client.workspace()
  const widgets=connected.widgets.map(({id},i)=>({id,group:'Team',position:[i*300,50,.5]}))
  const saved=await client.layout({revision,widgets})
  assert.equal(saved.revision,revision+1)
  await assert.rejects(client.layout({revision:saved.revision,widgets:[{...widgets[0],position:[200,10,.5]},{id:'missing'}]}))
  const compiled=JSON.parse(execFileSync(app,['--compile-workspace',root],{env}))
  assert.deepEqual(compiled.widgets.map(({id,group,position})=>({id,group,position})),widgets)
})

test('Planner saves reordered headers and moves the filtered SQLite task',async t=>{
  const {request,link,root,env}=await launch(t,async()=>({page:'examples/planner.js'}))
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const client=adria(link.origin,token)
  const {revision,connected}=await client.workspace()
  const {id}=connected.widgets[0]
  const reordered=await client.action({revision,id,action:'onColumnMove:board:0:2'})
  const filtered=await client.action({revision:reordered.revision,id,action:'mount',state:{search:'Help center'}})
  const widget=filtered.connected.widgets[0]
  const board=widget.detail.column.at(-1).column.at(-1)
  assert.deepEqual(board.lists.map(l=>l.items.length),[0,0,1])
  await client.action({revision:filtered.revision,id,action:'onMove:board:2:0:0:0'})
  const [saved]=JSON.parse(execFileSync(app,['--compile-workspace',root],{env})).widgets
  assert.deepEqual(saved.state.lanes.map(l=>l.id),['doing','done','todo'])
  assert.equal(saved.state.tasks.find(t=>t.id==='task2').column,'doing')
  assert.equal(saved.state.tasks.find(t=>t.id==='task1').column,'todo')
})

test('a rejected Kanban move keeps the original revision, column and task order',async t=>{
  const {request,link}=await launch(t,async dir=>{
    const page=join(dir,'tickets.js')
    await writeFile(page,`export default function Tickets({ui,state}) {
      return ui.kanban("tasks").bind("columns").key("board")
        .onCardMove(({toColumn})=>{if(toColumn==="blocked") throw Error("Update refused")})
        .onChange(()=>state.changes++)
    }
export const defaults = {"changes":0,"columns":[{"id":"a","name":"Open"},{"id":"blocked","name":"Blocked"},{"id":"done","name":"Done"}],"tasks":[{"id":"t1","name":"One","column":"a"},{"id":"t2","name":"Two","column":"a"}]}`)
    return {page}
  })
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const client=adria(link.origin,token)
  const {revision,connected}=await client.workspace()
  const {id,state}=connected.widgets[0]
  await assert.rejects(client.action({revision,id,action:'onCardMove:board:0:0:1:0'}),/Update refused/)
  const failed=await client.workspace()
  assert.equal(failed.revision,revision)
  assert.deepEqual(failed.connected.widgets[0].state,state)
  const saved=await client.action({revision,id,action:'onCardMove:board:0:0:2:0'})
  assert.equal(saved.revision,revision+1)
  assert.equal(saved.connected.widgets[0].state.changes,1)
  assert.deepEqual(saved.connected.widgets[0].state.tasks,[state.tasks[1],{...state.tasks[0],column:'done'}])
})

test('Kanban details are returned to the caller without changing the shared workspace',async t=>{
  const {request,link}=await launch(t,async()=>({page:'examples/projects.js'}))
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const client=adria(link.origin,token)
  const {revision,connected}=await client.workspace()
  const [board]=connected.widgets
  const result=await client.action({revision,id:board.id,action:'onCardClick:board:1'})
  assert.equal(result.cardDialog.title,board.state.tasks[1].name)
  assert.equal(result.revision,revision)
  assert.equal((await client.workspace()).cardDialog,undefined)
})

test('a connected SQLite action commits once and survives a fresh process',async t=>{
  const {request,link,root,env}=await launch(t,async()=>({page:'examples/customers.js'}))
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const client=adria(link.origin,token)
  const {revision,connected}=await client.workspace()
  const action={id:connected.widgets[0].id,revision,action:'onClick:add',state:{name:'New account from the browser'}}
  const saved=await client.action(action)
  assert.equal(saved.revision,revision+1)
  await assert.rejects(client.action(action),/Workspace changed/)
  const compiled=JSON.parse(execFileSync(app,['--compile-workspace',root],{env}))
  assert.match(JSON.stringify(compiled.widgets[0].detail),/New account from the browser/)
})

test('server renders through a local MCP worker and drives a persistent ACP session',{timeout:30000},async t=>{
  const {request,link}=await launch(t,async dir=>{
    const page=join(dir,'sample.js'),config=join(dir,'tools.json'),script=join(dir,'fixture.mjs')
    await writeFile(script,`
      import {createInterface} from 'node:readline'
      let model='default'
      for await(const line of createInterface({input:process.stdin})){
        const {id,method,params}=JSON.parse(line)
        if(id==null) continue
        const result=method==='initialize'?{protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'test',version:'1'}}:
          method==='session/new'?{sessionId:'fixture',configOptions:[{id:'model',category:'model',type:'select',currentValue:model,options:[{value:'default'},{value:'chosen'}]}]}:
          method==='session/set_config_option'?{value:model=params.value}:
          method==='session/prompt'?{stopReason:'end_turn'}:
          method==='tools/list'?{tools:[{name:'list',annotations:{readOnlyHint:true},inputSchema:{type:'object'}}]}:
          {content:[{type:'text',text:'[{"name":"Ada"}]'}]}
        if(method==='session/prompt') console.log(JSON.stringify({jsonrpc:'2.0',method:'session/update',params:{sessionId:'fixture',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:model==='chosen'?'Ready':'Wrong model'}}}}))
        console.log(JSON.stringify({jsonrpc:'2.0',id,result}))
      }`)
    await mkdir(join(dir,'.adria'))
    await writeFile(join(dir,'.adria','agents.json'),JSON.stringify({Fixture:[process.execPath,script]}))
    await writeFile(join(dir,'.adria','selected-agent'),'Fixture')
    await writeFile(config,JSON.stringify({mcp:{servers:{demo:{type:'local',command:[process.execPath,script]}}},apps:{sample:{read:['demo.list']}}}))
    await writeFile(page,`export default function Sample({ui,query,tools}) {
      return ui.resourceTable(query("rows",()=>tools.demo.list({}),{every:60,background:true}),[ui.tableColumn("name")])
    }`)
    return {page,flags:['--tools',config]}
  })
  const {token}=await (await request('pair',link.hash.slice(1),{})).json()
  const call=async(path,data)=>(await request(path,token,data)).json()
  const {connected,revision}=await call('workspace')
  assert.equal(connected.widgets[0].detail.table[1][0],'Ada')
  assert.deepEqual((await call('jobs')).apps,['sample'])
  assert.equal(JSON.stringify(await call('connections')).includes('fixture.mjs'),false)
  assert.equal((await request('session/prepare',token,{revision})).status,202)
  let prepared
  for(let i=0;i<300;i++){
    prepared=await call('session')
    if(!prepared.preparing) break
  }
  assert.deepEqual(prepared.models,['default','chosen'])
  assert.equal(prepared.busy,false)
  assert.deepEqual(prepared.messages,[])
  for(const prompt of ['hello','Long pasted example\n'.repeat(1024)]){
    assert.equal((await request('session/prompt',token,{revision,prompt,model:'chosen'})).status,202)
    let session
    for(let i=0;i<300;i++){
      session=await call('session')
      if(!session.busy) break
    }
    assert.equal(session.busy,false)
    assert.equal(session.agent,'Fixture')
    assert.equal(session.messages.filter(m=>m.role==='You').at(-1).text,prompt)
    assert.equal(session.messages.filter(m=>m.text==='Ready').length,prompt==='hello'?1:2,session.status)
  }
})

test('two connected clients share revisions but keep focus, scrolling and unsubmitted drafts local',
  {skip:!process.env.ADRIA_CHROMIUM,timeout:30000},async t=>{
  const {chromium,expect}=await import('@playwright/test')
  const {link,request}=await launch(t,async dir=>{
    const page=join(dir,'notes.js')
    const fields=Array.from({length:30},(_,i)=>i+1)
    await writeFile(page,pageSource(`export default function Notes({ui}){
      return ui.column(...[${fields}].map(i=>ui.input("note"+i).label("Note "+i)))
    }`,Object.fromEntries(fields.map(i=>['note'+i,'']))))
    return {page}
  })
  const browser=await chromium.launch({executablePath:process.env.ADRIA_CHROMIUM,args:['--disable-gpu']})
  t.after(()=>browser.close())
  const note=(page,i)=>page.getByRole('textbox',{name:`Note ${i}`,exact:true})
  async function open(url){
    const page=await browser.newPage({reducedMotion:'reduce'})
    await page.goto(url)
    await page.waitForSelector('#server')
    const {width,height}=page.viewportSize()
    await page.mouse.click(width/2,height/2)
    await expect(note(page,1)).toBeVisible()
    return page
  }
  const first=await open(link.href)
  const token=await first.evaluate(()=>sessionStorage.getItem('adria'))
  const {code}=await (await request('pairing',token,{})).json()
  const second=await open(`${link.origin}/#${code}`)
  const read=async()=> (await request('workspace',token)).json()
  const before=await read()
  const top=await note(second,1).boundingBox()
  await first.mouse.wheel(0,400)
  await expect(note(first,1)).not.toBeVisible()
  assert.deepEqual(await note(second,1).boundingBox(),top)
  await note(first,8).click()
  await note(second,7).click()
  await expect(note(first,8)).toBeFocused()
  await expect(note(second,7)).toBeFocused()

  // Hold the binding autosave until we have inspected both clients and the server.
  const now=Date.now()
  await second.clock.install({time:now})
  await second.clock.pauseAt(now+10000)
  await note(second,7).fill('Private note')
  await second.clock.runFor(100)
  await expect(note(second,7)).toHaveValue('Private note')
  await expect(note(first,7)).toHaveValue('')
  const unsaved=await read()
  assert.equal(unsaved.revision,before.revision)
  assert.equal(unsaved.connected.widgets[0].state.note7,'')
  const saved=second.waitForResponse(r=>r.url().endsWith('/actions'),{timeout:5000})
  const synced=first.waitForResponse(r=>r.url().endsWith('/workspace'),{timeout:5000})
  await second.clock.resume()
  for(const response of await Promise.all([saved,synced])){
    const result=await response.json()
    assert.equal(result.revision,before.revision+1)
    assert.equal(result.connected.widgets[0].state.note7,'Private note')
  }
  await expect(note(first,7)).toHaveValue('Private note')
  await expect(note(first,1)).not.toBeVisible()
  await expect(note(first,8)).toBeFocused()
  await expect(note(second,7)).toBeFocused()
})

test('embedded web client opens a paired workspace', {skip:!process.env.ADRIA_CHROMIUM,timeout:30000},async t=>{
  const {chromium}=await import('@playwright/test')
  const {link,request}=await launch(t,async()=>({page:['examples/counter.js','examples/settings.js']}))
  const browser=await chromium.launch({executablePath:process.env.ADRIA_CHROMIUM,args:['--disable-gpu']})
  t.after(()=>browser.close())
  const page=await browser.newPage({reducedMotion:'reduce'})
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>{if(m.type()==='error') console.error(m.text())})
  const res=await page.goto(link.href)
  assert.equal(res.status(),200)
  for(const [name,type] of [['Adria-Mark.svg','image/svg+xml'],['Adria-Logo.svg','image/svg+xml'],['adria-256.png','image/png']]){
    const asset=await fetch(`${link.origin}/${name}`)
    assert.equal(asset.headers.get('content-type'),type)
    assert.ok((await asset.arrayBuffer()).byteLength>500)
  }
  await page.waitForSelector('#server, #error:not([hidden])',{timeout:10000})
  assert.equal(await page.locator('#error').textContent(),'')
  const token=await page.evaluate(()=>sessionStorage.getItem('adria'))
  const {code}=await (await request('pairing',token,{})).json()
  const other=await browser.newPage({reducedMotion:'reduce'})
  await other.goto(`${link.origin}/#${code}`)
  await other.waitForSelector('#server')
  const button=name=>page.getByRole('button',{name,exact:true}).first().evaluate(el=>el.click())
  await page.keyboard.press('Control+p')
  const search=page.getByRole('textbox',{name:'Search title, ID or group…'})
  await search.waitFor({timeout:4000})
  await page.keyboard.press('ArrowDown')
  assert.ok(await search.evaluate(el=>document.activeElement===el))
  await page.keyboard.press('Escape')
  await search.waitFor({state:'detached',timeout:4000})
  await button('Canvas options')
  await button('Group apps')
  const {width,height}=page.viewportSize()
  const x=width/2-210,y=height/2
  await page.mouse.click(x,y)
  await page.mouse.click(width/2+210,y)
  await page.getByRole('textbox').first().fill('Operations',{timeout:4000})
  const grouping=page.waitForResponse(r=>r.url().endsWith('/layout'),{timeout:5000})
  const updated=other.waitForResponse(r=>r.url().endsWith('/workspace'),{timeout:5000})
  await button('Group (2)')
  const result=await (await grouping).json()
  assert.deepEqual(result.connected.widgets.map(w=>w.group),['Operations','Operations'])
  assert.equal((await (await updated).json()).revision,result.revision)
  const moved=other.waitForResponse(r=>r.url().endsWith('/workspace'),{timeout:5000})
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+30,y+20,{steps:4})
  await page.mouse.up()
  const after=await (await moved).json()
  assert.equal(after.revision,result.revision+1)
  assert.deepEqual(after.connected.widgets.map(w=>w.position),
    result.connected.widgets.map(({position:[x,y,z]},i)=>i===0?[x+30,y+20,z]:[x,y,z]))
  const synced=other.waitForResponse(r=>r.url().endsWith('/workspace'),{timeout:8000})
  await page.mouse.click(x+30,y+20)
  const increment=page.getByRole('button',{name:'Increment'}).first()
  await increment.waitFor({timeout:4000})
  const action=page.waitForResponse(r=>r.url().endsWith('/actions'),{timeout:4000})
  await increment.evaluate(el=>el.click())
  assert.equal((await (await action).json()).connected.widgets[0].state.count,1)
  assert.equal((await (await synced).json()).connected.widgets[0].state.count,1)
  await page.click('#server')
  await page.waitForFunction(()=>document.body.style.getPropertyValue('--kit-primary'))
  assert.ok(await page.locator('dialog').evaluate(el=>{
    const style=getComputedStyle(el)
    return parseFloat(style.borderRadius)===parseFloat(style.getPropertyValue('--kit-panel-radius')) &&
      style.backgroundColor!=='rgba(0, 0, 0, 0)'
  }))
  await page.setViewportSize({width:375,height:610})
  assert.ok(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth))
  await page.setViewportSize({width:1080,height:790})
  assert.equal(await page.getByText('Pair',{exact:true}).count(),1)
  await page.getByText('Pair',{exact:true}).click()
  const pairing=page.getByRole('dialog',{name:/One-time link/})
  await pairing.waitFor()
  assert.ok((await pairing.locator('input').inputValue()).startsWith(link.origin+'/#'))
  await page.keyboard.press('Escape')
  await pairing.waitFor({state:'detached'})
  await page.getByText('Jobs',{exact:true}).click()
  await page.getByText('Pause',{exact:true}).click()
  await page.getByText('Resume',{exact:true}).waitFor()
  await page.route('**/api/v1/session',route=>route.fulfill({json:{
    agents:['Fixture'],agent:'Fixture',models:['one','provider/Two'],model:'one',
    messages:[{role:'You',text:'Hello'},{role:'Assistant',text:'Checking'},
      {role:'Tool',serial:3,category:'read',title:'adria_get_app',status:'completed',text:'Fixture · adria_get_app'},
      {role:'Tool failed',serial:4,category:'check',title:'adria_validate_app',status:'failed',text:'Invalid binding'}]
  }}))
  await page.locator('dialog nav').getByText('Genesis',{exact:true}).click()
  await page.getByPlaceholder('Search models…').fill('TWO')
  assert.equal(await page.locator('dialog select[aria-label=Model]').inputValue(),'provider/Two')
  assert.deepEqual(await page.locator('dialog article > p').allTextContents(),['Hello','Checking'])
  const group=page.locator('dialog .activity > summary')
  assert.equal(await group.textContent(),'1 read · 1 check · 1 failed')
  await group.click()
  await page.locator('dialog .call > summary.failed').click()
  assert.equal(await page.locator('dialog .call[open] p').textContent(),'Invalid binding')
  await page.context().grantPermissions(['clipboard-read','clipboard-write'])
  await page.getByText('Copy error',{exact:true}).click()
  await page.getByText('Error copied',{exact:true}).waitFor()
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'Invalid binding')
  await page.reload()
  await page.waitForSelector('#server')
  assert.equal(new URL(page.url()).hash,'')
})
