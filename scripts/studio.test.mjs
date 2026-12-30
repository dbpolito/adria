import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,writeFileSync,rmSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {app as executable} from './native.mjs'
import {scaffold,bundle,watchPage,migration} from './studio.mjs'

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
  const page=join(dir,'Counter.js')
  scaffold(page)
  const source=readFileSync(page,'utf8').split('export const defaults = ')[0]
  let resolve
  const live=watchPage(dir,page,[],error=>resolve(error))
  t.after(()=>{live.close();rmSync(dir,{recursive:true,force:true})})
  const edit=text=>new Promise(done=>{resolve=done;writeFileSync(page,source+'export const defaults = '+text)})
  const original=readFileSync(live.scene,'utf8')
  assert.match((await edit('{')).message,/Counter.js/)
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
  // The user's launch directory need not contain the checkout or its examples.
  const call=mode=>spawnSync(executable,[mode,root],{cwd:dir,encoding:'utf8'})
  const created=call('--init-examples')
  assert.equal(created.status,0,created.stderr)
  assert.notEqual(call('--init-examples').status,0)
  const reopened=call('--compile-workspace')
  assert.equal(reopened.status,0,reopened.stderr)
  const {widgets}=JSON.parse(reopened.stdout)
  assert.equal(widgets.length,30)
  const learn=widgets.find(w=>w.id==='learn')
  assert.equal(learn.preview.column[0].badge,'MCP')
  const entry=join(root,'apps','learn','index.js')
  writeFileSync(entry,readFileSync(entry,'utf8').replace('Search the docs','Custom search'))
  const edited=call('--compile-workspace')
  assert.equal(edited.status,0,edited.stderr)
  assert.equal(JSON.parse(edited.stdout).widgets.find(w=>w.id==='learn').preview.column[0].badge,'Sample')
  for(const w of widgets) {
    const path=join(root,'apps',w.id)
    assert.equal(existsSync(join(path,'index.state.json')),false)
    assert.equal(existsSync(join(path,'seeders')),false)
    if(!w.program) continue
    const source=readFileSync(join(path,'index.js'),'utf8')
    if(w.program.startsWith('export default function')) {
      assert.match(source,/^import /,w.id)
      assert.doesNotMatch(source,/@adria-page/)
      for(const [,file] of source.matchAll(/^import \w+ from "([^"]+)"/gm))
        assert.match(readFileSync(join(path,file),'utf8'),/^export default function /)
    } else assert.equal(source.trim(),w.program.trim())
  }
})

test('workspace tables isolate apps, seed once, and page through SQL results beyond the canvas limit',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-db-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const root=join(dir,'team')
  const call=(...args)=>spawnSync(process.platform==='win32'?'./adria.exe':'./adria',args,{encoding:'utf8'})
  const init=call('--init-workspace',root,'examples/crm.js','examples/projects.js','examples/planner.js')
  assert.equal(init.status,0,init.stderr)
  const file=join(root,'state.sqlite')
  const db=new DatabaseSync(file)
  try {
    assert.equal(db.prepare('SELECT count(*) AS n FROM adria_migrations').get().n,6)
    for(const {state} of db.prepare('SELECT state FROM app_state').all())
      assert.doesNotMatch(state,/"(companies|contacts|tasks|lanes|columns)":/)
    assert.equal(db.prepare('SELECT count(*) AS n FROM app_projects__tasks').get().n,6)
    assert.equal(db.prepare('SELECT count(*) AS n FROM app_planner__tasks').get().n,4)
    db.exec("UPDATE app_planner__tasks SET name='External edit' WHERE id='task1'")
    db.exec("DELETE FROM app_crm__contacts")
    const add=db.prepare('INSERT INTO app_crm__companies(id,name,stage,amount) VALUES(?,?,?,?)')
    for(let i=0;i<120;i++) add.run('a'+i,`Company ${String(i).padStart(3,'0')}`,'Active',i)
    const state=JSON.parse(db.prepare("SELECT state FROM app_state WHERE id='crm'").get().state)
    db.prepare("UPDATE app_state SET state=? WHERE id='crm'").run(JSON.stringify({...state,query:'company',sort:1,page:21}))
  } finally { db.close() }
  const open=()=>call('--compile-workspace',root)
  const result=open()
  assert.equal(result.status,0,result.stderr)
  const [crm,projects,planner]=JSON.parse(result.stdout).widgets
  assert.equal(crm.state.companies,undefined)
  const table=crm.detail.column.at(-1)
  assert.equal(table.totalRows,120)
  assert.equal(table.table.length,6)
  assert.equal(table.table[1][0],'Company 105')
  assert.equal(crm.preview.column[2].text,'0 contacts')
  assert.equal(planner.state.tasks[0].name,'External edit')
  assert.equal(projects.state.tasks[0].name,'Keyboard navigation')
  const crmDir=join(root,'apps/crm')
  assert.doesNotMatch(readFileSync(join(crmDir,'index.js'),'utf8'),/migrations|seeders|db\.migrate/)
  writeFileSync(join(crmDir,'migrations','2026_12_27_000001_create_crm.js'),
    'export default function Old(){ throw Error("already ran") }')
  assert.equal(open().status,0)
})

test('automatic migrations use filename order, skip completed files and roll back failed batches',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-migrate-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const root=join(dir,'workspace'),page=join(dir,'Notes.js')
  const call=(...args)=>spawnSync(process.platform==='win32'?'./adria.exe':'./adria',args,{encoding:'utf8'})
  const open=()=>call('--compile-workspace',root)
  const entry='export default function Notes({ui,db}) { return ui.text(String(db.table("notes").count())) }'
  writeFileSync(page,entry)
  mkdirSync(join(dir,'migrations'))
  const first='2026_01_01_000001_create_notes.js',second='2026_01_01_000002_create_comments.js'
  const up=body=>`export default function Up({schema,db}) { ${body} }`
  writeFileSync(join(dir,'migrations',second),up('schema.create("comments",t=>{t.id();t.foreignId("note").references("notes")});db.table("comments").insert({id:1,note:1})'))
  writeFileSync(join(dir,'migrations',first),up('schema.create("notes",t=>t.id());db.table("notes").insert([{id:1}])'))
  const preview=join(dir,'preview')
  mkdirSync(preview)
  assert.equal(JSON.parse(bundle(preview,page,[]).scene).widgets[0].detail.text,'1')
  const init=call('--init-workspace',root,page)
  assert.equal(init.status,0,init.stderr)
  const app=join(root,'apps/notes')
  assert.equal(existsSync(join(app,'index.state.json')),false)
  const inspect=()=>{
    const db=new DatabaseSync(join(root,'state.sqlite'))
    try {
      return {
        files:db.prepare('SELECT filename FROM adria_migration_runs WHERE app=? ORDER BY id').all('notes').map(r=>r.filename),
        tables:db.prepare('SELECT name FROM adria_migrations WHERE app=? ORDER BY name').all('notes').map(r=>r.name)
      }
    } finally { db.close() }
  }
  const before={files:[first,second],tables:['comments','notes']}
  assert.deepEqual(inspect(),before)
  const third='2026_01_02_000001_create_tags.js',last='2026_01_03_000001_finish.js'
  writeFileSync(join(app,'migrations',third),up('schema.create("tags",t=>t.id())'))
  writeFileSync(join(app,'migrations',last),up('schema.create("bad; DROP TABLE app_state",t=>t.id())'))
  assert.notEqual(open().status,0)
  assert.deepEqual(inspect(),before)
  writeFileSync(join(app,'migrations',last),up('schema.create("authors",t=>t.id())'))
  writeFileSync(join(app,'index.js'),'export default function Notes({ui}) { throw Error("render failed") }')
  assert.notEqual(open().status,0)
  assert.deepEqual(inspect(),before)
  writeFileSync(join(app,'index.js'),entry)
  for(let i=0;i<2;i++) {
    const result=open()
    assert.equal(result.status,0,result.stderr)
    assert.deepEqual(inspect(),{files:[first,second,third,last],tables:['authors','comments','notes','tags']})
  }
  assert.throws(()=>migration(app,'../invalid'),/table name/)
  const generated=migration(app,'categories')
  assert.match(generated,/\d{4}_\d\d_\d\d_\d{6}_create_categories\.js$/)
  assert.equal(open().status,0)
  assert.ok(inspect().tables.includes('categories'))
  const data=join(app,'migrations','2099_01_01_000001_add_notes.js')
  writeFileSync(data,up('db.table("notes").insert([{id:2},{id:1}])'))
  assert.notEqual(open().status,0)
  writeFileSync(data,up('db.table("notes").insert({id:2})'))
  for(let i=0;i<2;i++) assert.equal(JSON.parse(open().stdout).widgets[0].detail.text,'2')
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
  writeFileSync(path,`export default function Counter({ui,state}) { return ui.text(state.label+" "+state.count) }
export const defaults = {"count":2,"label":"Updated"}`)
  const reopen=()=>JSON.parse(call('--compile-workspace',root).stdout).widgets[0]
  assert.equal(reopen().detail.text,'Updated 17')
  const db=new DatabaseSync(join(root,'state.sqlite'))
  try { db.prepare('UPDATE app_state SET state=? WHERE id=?').run('{"count":42}','counter') } finally { db.close() }
  assert.equal(reopen().detail.text,'Updated 42')
  const edited=readFileSync(path)
  writeFileSync(path,'broken')
  assert.notEqual(call('--compile-workspace',root).status,0)
  writeFileSync(path,edited)
  rmSync(join(root,'state.sqlite'))
  assert.equal(reopen().state.count,2)
})
