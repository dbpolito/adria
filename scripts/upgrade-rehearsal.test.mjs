import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {fileURLToPath} from 'node:url'
import {app} from './native.mjs'

function database(root,work){
  const db=new DatabaseSync(join(root,'state.sqlite'))
  try{return work(db)}finally{db.close()}
}

function snapshot(root){
  return Object.fromEntries(readdirSync(root,{recursive:true,withFileTypes:true})
    .filter(file=>file.isFile())
    .map(file=>{
      const path=join(file.parentPath,file.name)
      return [path.slice(root.length),readFileSync(path)]
    }))
}

test('rehearse a schema and sharing upgrade on existing data and recover the prior workspace',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-upgrade-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const run=(binary,...args)=>execFileSync(binary,args,{cwd:dir,encoding:'utf8',timeout:10000,stdio:'pipe',
    env:{...process.env,HOME:dir,USERPROFILE:dir}})
  const cli=(...args)=>run(process.env.ADRIA_CANDIDATE_BINARY||app,...args)
  const previous=(...args)=>run(process.env.ADRIA_PREVIOUS_BINARY||app,...args)
  const compile=root=>JSON.parse(cli('--compile-workspace',root)).widgets
  const live=join(dir,'live'),backup=join(dir,'backup'),preview=join(dir,'preview'),recovered=join(dir,'recovered')
  const report=join(dir,'report.js')
  writeFileSync(report,'export default function Report({ui}) { return ui.text("Private") }')
  previous('--init-workspace',live,fileURLToPath(new URL('../examples/directory.js',import.meta.url)),report)
  // A record added after setup distinguishes a restored database from a fresh install.
  database(live,db=>db.exec(`INSERT INTO app_directory__people(id,name,plan,status)
    VALUES(42,'Zoë','Team','Active')`))
  const people=root=>database(root,db=>db.prepare('SELECT * FROM app_directory__people ORDER BY id').all())
  const hasPlans=root=>database(root,db=>!!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='app_directory__plans'").get())
  const before=JSON.parse(previous('--compile-workspace',live)).widgets
  const rows=people(live)
  assert.match(JSON.stringify(before),/Zoë/)
  assert.equal(hasPlans(live),false)
  const original=snapshot(live)
  previous('--backup-workspace',live,backup)
  cli('--restore-workspace',backup,preview)
  cli('--checkpoint',preview,'before-upgrade')

  const directory=join(preview,'apps','directory')
  writeFileSync(join(directory,'migrations','2026_12_30_000002_plans.js'),`export default function Plans({schema,db}){
    schema.create("plans",t=>{t.string("id");t.string("label");t.shareWith("report")})
    db.table("plans").insert({id:"Team",label:"Team plan"})
  }`)
  writeFileSync(join(directory,'index.js'),`export default function Directory({ui,db}){
    const person=db.table("people").find(42)
    return ui.text(person.name+": "+db.table("plans").find(person.plan).label)
  }`)
  const reader=join(preview,'apps','report','index.js')
  writeFileSync(reader,`export default function Report({ui,db}){
    return ui.text(db.related("directory","plans").find("Team").label)
  }`)
  for(let open=0;open<2;open++){
    const widgets=compile(preview)
    assert.equal(widgets.find(w=>w.id==='directory').detail.text,'Zoë: Team plan')
    assert.equal(widgets.find(w=>w.id==='report').detail.text,'Team plan')
    assert.deepEqual(people(preview),rows)
  }
  assert.equal(hasPlans(preview),true)
  const diff=cli('--diff-checkpoint',preview,'before-upgrade')
  assert.match(diff,/directory\/index.js/)
  assert.match(diff,/report\/index.js/)
  assert.deepEqual(snapshot(live),original)

  writeFileSync(reader,`export default function Report({ui,db}){
    return ui.text(db.related("directory","people").find(42).name)
  }`)
  assert.throws(()=>compile(preview),/not shared/)
  cli('--restore-workspace',join(preview,'.adria-history','before-upgrade'),recovered)
  assert.deepEqual(compile(recovered),before)
  assert.deepEqual(JSON.parse(previous('--compile-workspace',recovered)).widgets,before)
  assert.deepEqual(people(recovered),rows)
  assert.equal(hasPlans(recovered),false)
  assert.deepEqual(snapshot(live),original)
})
