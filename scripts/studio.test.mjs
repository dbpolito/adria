import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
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
  const file=join(dir,'apps')
  const create=()=>spawnSync(process.execPath,['scripts/studio.mjs','workspace',file,
    'examples/crm.js','examples/planner.js','examples/insights.js'],{encoding:'utf8'})
  const result=create()
  assert.equal(result.status,0,result.stderr)
  const canvas=JSON.parse(readFileSync(join(file,'workspace.json')))
  assert.deepEqual(canvas.widgets.map(w=>w.id),['crm','planner','insights'])
  for(const w of canvas.widgets) {
    assert.equal(w.source,'page')
    for(const key of ['program','state','initialState','detail','preview']) assert.ok(!(key in w))
    assert.equal(readFileSync(join(file,'apps',w.id,'index.js'),'utf8').trim(),readFileSync(`examples/${w.id}.js`,'utf8').trim())
  }
  const account=join(file,'apps/crm/pages/Account.js')
  assert.equal(readFileSync(account,'utf8').trim(),readFileSync('examples/pages/Account.js','utf8').trim())
  writeFileSync(account,readFileSync(account,'utf8').replace('Save account','Save changes'))
  const run=()=>spawnSync(process.platform==='win32'?'./adria.exe':'./adria',['--compile-workspace',file],{encoding:'utf8'})
  const reopened=run()
  assert.equal(reopened.status,0,reopened.stderr)
  assert.match(JSON.parse(reopened.stdout).widgets[0].program,/Save changes/)
  writeFileSync(account,'export default function Wrong() {}')
  assert.notEqual(run().status,0)
  const db=new DatabaseSync(join(file,'state.sqlite'),{readOnly:true})
  try {
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
    assert.equal(db.prepare('SELECT count(*) AS total FROM app_state').get().total,3)
  } finally { db.close() }
  assert.equal(create().status,1)
})

test('every showcase app opens from editable local files with the current example layout',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-examples-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const root=join(dir,'Examples')
  const call=mode=>spawnSync(process.platform==='win32'?'./adria.exe':'./adria',[mode,root],{encoding:'utf8'})
  const created=call('--init-examples')
  assert.equal(created.status,0,created.stderr)
  assert.notEqual(call('--init-examples').status,0)
  const reopened=call('--compile-workspace')
  assert.equal(reopened.status,0,reopened.stderr)
  const {widgets}=JSON.parse(reopened.stdout)
  assert.equal(widgets.length,29)
  for(const w of widgets) {
    const path=join(root,'apps',w.id)
    JSON.parse(readFileSync(join(path,'index.state.json')))
    if(!w.program) continue
    const source=readFileSync(join(path,'index.js'),'utf8')
    if(w.program.startsWith('export default function')) {
      assert.match(source,/^import /,w.id)
      assert.doesNotMatch(source,/@adria-page/)
      for(const [,name] of source.matchAll(/^import (\w+) from/gm))
        assert.match(readFileSync(join(path,'pages',name+'.js'),'utf8'),/^export default function /)
    } else assert.equal(source.trim(),w.program.trim())
  }
})

test('migrate a snapshot, edit source and defaults, and reopen with SQLite live data',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-import-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const call=(...args)=>spawnSync(process.platform==='win32'?'./adria.exe':'./adria',args,{encoding:'utf8'})
  const file=join(dir,'old.json'),root=join(dir,'new')
  const scene=JSON.parse(call('--compile-page','examples/counter.js').stdout)
  scene.widgets[0].initialState={count:0}
  scene.widgets[0].state.count=17
  const original=JSON.stringify(scene)
  writeFileSync(file,original)
  const result=call('--import-workspace',root,file)
  assert.equal(result.status,0,result.stderr)
  assert.equal(readFileSync(file,'utf8'),original)
  const path=join(root,'apps/counter/index.js')
  writeFileSync(path,`export default function Counter({ui,state}) { return ui.text(state.label+" "+state.count) }`)
  writeFileSync(join(root,'apps/counter/index.state.json'),'{"count":2,"label":"Updated"}')
  const reopen=()=>JSON.parse(call('--compile-workspace',root).stdout).widgets[0]
  assert.equal(reopen().detail.text,'Updated 17')
  const db=new DatabaseSync(join(root,'state.sqlite'))
  try { db.prepare('UPDATE app_state SET state=? WHERE id=?').run('{"count":42}','counter') } finally { db.close() }
  assert.equal(reopen().detail.text,'Updated 42')
  writeFileSync(path,'broken')
  assert.notEqual(call('--compile-workspace',root).status,0)
  writeFileSync(path,readFileSync('examples/counter.js'))
  rmSync(join(root,'state.sqlite'))
  assert.equal(reopen().state.count,2)
})
