import assert from 'node:assert/strict'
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
