import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {app,run} from './native.mjs'

test('the original single-file counter still dispatches saved unkeyed actions',async()=>{
  // Keep examples/counter.js from 7f9fcaf independent of today's linked pages.
  const program=`export default function Counter({ ui, state, initialState }) {
  return ui.column(
    ui.text("Counter").size("title"),
    ui.text(state.count).size("display"),
    ui.button("Increment")
      .variant("primary")
      .onClick(() => (state.count = Math.min(100, state.count + 1))),
    ui.button("Reset").variant("subtle").onClick(() => (state.count = initialState.count)),
  )
}`
  const widget={id:'counter',program,state:{count:41},initialState:{count:3}}
  const dispatch=async action=>JSON.parse(await run({id:widget.id,action,widgets:[widget]})).patches[0]
  const {detail}=await dispatch('mount')
  for(const [index,count] of [[2,42],[3,3]]){
    const patch=await dispatch(detail.column[index].onClick.script)
    assert.equal(patch.detail.column[1].text,String(count))
    assert.equal(patch.state.count,count)
    Object.assign(widget.state,patch.state)
  }
})

function database(root,work){
  const db=new DatabaseSync(join(root,'state.sqlite'))
  try{return work(db)}finally{db.close()}
}

test('restored SQLite records survive interrupted saves, restarts and a second backup',t=>{
  const dir=mkdtempSync(join(tmpdir(),'adria-recovery-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const cli=(...args)=>execFileSync(app,args,{cwd:dir,encoding:'utf8',timeout:10000})
  const root=join(dir,'original'),backup=join(dir,'backup'),restored=join(dir,'restored')
  const id='client:α/007',custom=JSON.stringify({tags:['north','β'],active:false})
  const page=join(dir,'index.js')
  writeFileSync(page,`export default function Contacts({ui,db}){
    const row=db.table("contacts").find(${JSON.stringify(id)})
    return ui.text(row ? row.id+" "+row.name+" "+JSON.parse(row.custom).tags.join(",") : "Empty")
  }`)
  mkdirSync(join(dir,'migrations'))
  writeFileSync(join(dir,'migrations','2026_12_28_000001_contacts.js'),`export default function Contacts({schema}){
    schema.create("contacts",t=>{t.string("id");t.string("name");t.string("custom")})
  }`)
  cli('--init-workspace',root,page)
  // Data entered after migration must come from the backup, never from reseeding.
  database(root,db=>{
    const insert=db.prepare('INSERT INTO app_contacts__contacts(id,name,custom) VALUES(?,?,?)')
    insert.run(id,'Ada',custom)
    insert.run('0007','Lin','keep me')
  })
  cli('--backup-workspace',root,backup)
  database(root,db=>db.exec('DELETE FROM app_contacts__contacts'))
  cli('--restore-workspace',backup,restored)

  function verify(path,title,name){
    const board=JSON.parse(cli('--compile-workspace',path))
    assert.equal(board.title,title)
    assert.equal(board.widgets[0].detail.text,`${id} ${name} north,β`)
    assert.throws(()=>readFileSync(join(path,'.adria-pending')),{code:'ENOENT'})
    database(path,db=>{
      const rows=db.prepare('SELECT id,name,custom FROM app_contacts__contacts ORDER BY id').all()
      assert.deepEqual(rows.map(row=>({...row})),[{id:'0007',name:'Lin',custom:'keep me'},{id,name,custom}])
    })
  }
  verify(restored,'Adria','Ada')
  const before=readFileSync(join(restored,'workspace.json'),'utf8')
  function interrupt(title,name,commit){
    database(restored,db=>{
      db.exec('BEGIN IMMEDIATE')
      db.prepare('UPDATE app_contacts__contacts SET name=? WHERE id=?').run(name,id)
      db.exec('UPDATE workspace SET revision=revision+1')
      const {revision}=db.prepare('SELECT revision FROM workspace').get()
      const after=JSON.stringify({...JSON.parse(before),title})
      writeFileSync(join(restored,'.adria-pending'),JSON.stringify({
        revision,files:[{app:'',name:'workspace.json',before,after}]
      }))
      // Closing before COMMIT rolls back SQLite. Both paths leave publication to startup.
      if(commit) db.exec('COMMIT')
    })
  }
  interrupt('Discarded','Lost',false)
  verify(restored,'Adria','Ada')
  interrupt('Published','Grace',true)
  verify(restored,'Published','Grace')
  verify(restored,'Published','Grace')

  const next=join(dir,'next'),copy=join(dir,'copy')
  cli('--backup-workspace',restored,next)
  cli('--restore-workspace',next,copy)
  verify(copy,'Published','Grace')
  verify(backup,'Adria','Ada')
})
