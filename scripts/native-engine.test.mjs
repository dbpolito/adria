import assert from 'node:assert/strict'
import {channel} from 'node:diagnostics_channel'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {nativeWorkspace} from '../engine/native.mjs'
import {createEngine} from '../engine/index.mjs'
import {app as binary} from './native.mjs'

test('native workspace requires absolute host paths',()=>{
  assert.throws(()=>nativeWorkspace({binary:'adria',root:tmpdir()}),/Absolute/)
  assert.throws(()=>nativeWorkspace({binary,root:'tenant'}),/Absolute/)
})

test('simultaneous loads share one native read per store and return independent results',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-load-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const stores=[]
  for(const label of ['one','two']){
    const store=nativeWorkspace({binary,root:join(dir,label+'.workspace')})
    await store.initialize()
    const source=`export default function Counter({ui}){return ui.text("${label}")}`
    await store.call('create_app',{source,revision:1})
    stores.push(store)
  }
  const audited=[]
  const {request}=await createEngine({version:1,identify:()=>({team:'team',user:'owner'}),
    authorize:()=>true,storage:()=>stores[0],limits:()=>({}),audit:event=>audited.push(event.outcome)
  }).open('session','counter')
  let launches=0
  const children=channel('child_process')
  const count=()=>launches++
  children.subscribe(count)
  t.after(()=>children.unsubscribe(count))
  const [a,b]=await Promise.all([request('load'),request('load')])
  assert.equal(launches,1)
  assert.deepEqual(audited,['ok','ok'])
  assert.deepEqual(a,b)
  assert.notEqual(a.files,b.files)
  const read=store=>store.call('get_app',{id:'counter'})
  const [one,two]=await Promise.all([read(stores[0]),read(stores[1]),
    assert.rejects(stores[0].call('get_app',{id:'counter',unexpected:true}),/Native workspace MCP call failed/)])
  assert.equal(launches,4)
  assert.match(one.source,/"one"/)
  assert.match(two.source,/"two"/)
})

test('saved callbacks recheck the host policy and app grant at every worker tool call',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-callback-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const store=nativeWorkspace({binary,root:join(dir,'Tenant.workspace')})
  await store.initialize()
  let allowed=true,granted=true,revoke=false
  const calls=[]
  const host={version:1,identify:()=>({team:'team',user:'owner'}),authorize:()=>true,
    storage:()=>store,limits:()=>({}),audit:()=>{},
    tools:()=>[{name:'kool.cost',mode:'read',allowed,granted,call({project}){
      calls.push(project)
      if(revoke) allowed=false
      return {cents:12}
    }}]}
  const {request}=await createEngine(host).open('session','costs')
  const source=`export default function Costs({ui,state,tools}){
    return ui.button("Refresh "+state.total).key("refresh").onClick(async()=>{
      const first=await tools.kool.cost({project:"A"})
      const second=await tools.kool.cost({project:"B"})
      state.total+=first.cents+second.cents
    })
  }
export const defaults = {"total":0}`
  const created=await request('create',{source,revision:1})
  const click=revision=>request('run',{revision,action:'onClick:refresh'})
  const saved=await click(created.revision)
  assert.equal(saved.connected.widgets[0].state.total,24)
  assert.deepEqual(calls,['A','B'])
  revoke=true
  await assert.rejects(click(saved.revision),/Native workspace action failed/)
  assert.deepEqual(calls,['A','B','A'])
  await assert.rejects(click(saved.revision))
  allowed=true
  granted=false
  await assert.rejects(click(saved.revision))
  assert.deepEqual(calls,['A','B','A'])
  const snapshot=await request('workspace')
  assert.equal(snapshot.revision,saved.revision)
  assert.equal(snapshot.connected.widgets[0].state.total,24)
})

test('a confirmed callback rechecks the write grant after the host approves its arguments',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-confirm-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const store=nativeWorkspace({binary,root:join(dir,'Tenant.workspace')})
  await store.initialize()
  let granted=true,revoke=true
  const writes=[],prompts=[]
  const {request}=await createEngine({
    version:1,identify:()=>({team:'team',user:'owner'}),authorize:()=>true,
    storage:()=>store,limits:()=>({}),audit:()=>{},
    tools:()=>[{name:'kool.send',mode:'write',version:'1',allowed:true,granted,
      call(params){writes.push(params);return {ok:true}}}],
    confirm(owner,app,name,params){
      prompts.push(name)
      if(name==='kool.send'){
        assert.deepEqual(params,{project:'A'})
        if(revoke) granted=false
      }
      return true
    }
  }).open('session','send')
  const source=`export default function Send({ui,tools}){
    return ui.button("Send").key("send").confirm("Send?").onClick(async()=>{
      await tools.kool.send({project:"A"})
    })
  }`
  const {revision}=await request('create',{source,revision:1})
  const click=confirmed=>request('run',{revision,action:'onClick:send',confirmed})
  await assert.rejects(click(false))
  assert.deepEqual(prompts,[])
  await assert.rejects(click(true))
  assert.deepEqual(prompts,['action','kool.send'])
  assert.deepEqual(writes,[])
  granted=true
  revoke=false
  await click(true)
  assert.deepEqual(writes,[{project:'A'}])
})

test('native authoring saves, workflows roll back and an action persists once',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'adria-native-test-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const root=join(dir,'Tenant.workspace')
  const storage=nativeWorkspace({binary,root})
  const {initialize,call,action}=storage
  const engine=createEngine({version:1,identify:()=>({team:'team',user:'owner'}),
    authorize:()=>true,storage:()=>storage,limits:()=>({}),audit:()=>{}})
  const {request}=await engine.open('session','counter')
  await initialize()
  assert.deepEqual((await call('list_connections')).tools,[])
  const {revision}=await call('get_canvas')
  const initial=`export default function Counter({ui,state}){
    return ui.column(ui.text("Count "+state.count),
      ui.button("Add").key("add").onClick(()=>{state.count++}))
  }

export const defaults = {
  "count": 0
}`
  const created=await request('create',{revision,source:initial})
  const {id}=created
  const source=initial.replace('Count ','Total ')
  const draft=await request('validate',{id,source})
  assert.equal(draft.widget.detail.column[0].text,'Total 0')
  assert.equal((await call('get_app',{id})).source,initial)
  const saved=await request('save',{revision:created.revision,source})
  assert.equal(saved.saved,true)
  assert.equal((await request('load')).source,source)
  const body={id,revision:saved.revision,action:'onClick:add'}
  const flow=await request('verify',{steps:[{action:body.action,expectText:'Total 1'}]})
  assert.equal(flow.completed,1)
  assert.equal((await call('render_app',{id})).widget.detail.column[0].text,'Total 0')
  const committed=await request('run',body)
  assert.equal(committed.revision,saved.revision+1)
  assert.equal(committed.connected.widgets.find(w=>w.id===id).state.count,1)
  await assert.rejects(action(body),{message:'Native workspace action failed'})
  const reload=nativeWorkspace({binary,root})
  const snapshot=await reload.workspace()
  assert.equal(snapshot.revision,committed.revision)
  assert.equal(snapshot.connected.widgets.find(w=>w.id===id).state.count,1)
  assert.equal((await reload.call('render_app',{id})).widget.detail.column[0].text,'Total 1')
})
