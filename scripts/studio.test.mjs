import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {scaffold,bundle,watchPage} from './studio.mjs'

test('studio compiles explicit components and rejects broken edits without replacing sources',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-studio-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const page=join(dir,'Contacts.js'),card=join(dir,'Summary.js'),out=join(dir,'out')
  mkdirSync(out)
  scaffold(page)
  scaffold(card,true)
  assert.throws(()=>scaffold(page),/exists/)
  assert.equal(JSON.parse(bundle(out,page,[]).scene).widgets[0].state.count,0)
  const text='export default function Contacts({ ui }) { return Summary({ title:"A {literal}" }) }'
  writeFileSync(page,text)
  const {scene}=bundle(out,page,[card])
  assert.equal(JSON.parse(scene).widgets[0].detail.card[0].text,'A ｛literal｝')
  writeFileSync(card,'function Summary( {')
  assert.throws(()=>bundle(out,page,[card]),/Summary.js/)
  assert.equal(readFileSync(page,'utf8'),text)
})

test('live reload keeps the last valid scene and recovers from state errors',{timeout:10000},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-reload-'))
  const page=join(dir,'Counter.js'),state=join(dir,'Counter.state.json')
  scaffold(page)
  let resolve
  const live=watchPage(dir,page,[],error=>resolve(error))
  t.after(()=>{live.close();rmSync(dir,{recursive:true,force:true})})
  const edit=text=>new Promise(done=>{resolve=done;writeFileSync(state,text)})
  const original=readFileSync(live.scene,'utf8')
  assert.match((await edit('{')).message,/Counter.state.json/)
  assert.equal(readFileSync(live.scene,'utf8'),original)
  assert.equal(await edit('{"count":42}'),undefined)
  assert.equal(JSON.parse(readFileSync(live.scene)).widgets[0].state.count,42)
})

test('persistent workspace starts with three distinct applications and cannot be overwritten',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-canvas-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const file=join(dir,'apps.json')
  const create=()=>spawnSync(process.execPath,['scripts/studio.mjs','workspace',file,
    'examples/crm.js','examples/planner.js','examples/insights.js'],{encoding:'utf8'})
  const result=create()
  assert.equal(result.status,0,result.stderr)
  const canvas=JSON.parse(readFileSync(file))
  assert.deepEqual(canvas.widgets.map(w=>w.id),['crm','planner','insights'])
  assert.equal(create().status,1)
})
