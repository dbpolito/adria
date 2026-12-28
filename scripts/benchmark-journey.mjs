import {DatabaseSync} from "node:sqlite"
import {readFile,writeFile} from "node:fs/promises"
import {join} from "node:path"
import {withReviewer} from "./benchmark-flows.mjs"
import {execFile} from "node:child_process"
import {promisify} from "node:util"
import {app} from "./native.mjs"

function splitView(node){
  if(!node || typeof node!=="object") return false
  const children=node.split??node.row??node.grid
  if(Array.isArray(children) && children.length===2){
    const parts=children.map(c=>JSON.stringify(c))
    if(parts.some((p,i)=>p.includes('"input":"draft"') && parts[1-i].includes("Northwind"))) return true
  }
  return Object.values(node).some(splitView)
}

export const journey=[
  'Create CRM (id crm). Use SQLite companies with integer id and name, seed Northwind. Show all names and a draft name input bound to draft plus an Add company button keyed add. It inserts the draft and clears it. Leave Counter unchanged.',
  'Add a linked contacts page and a Contacts button keyed contacts. Append a migration creating contacts with a company foreign key to companies.id. Seed Ivy for Northwind. Show Ivy with the company name on the new page. Keep the company list, input, actions and current draft intact.',
  'Import Acorn and Cedar as additional companies once using a new migration. Add a company count KPI above the list. Preserve all data and navigation.',
  'Change the main view to a responsive split with the company list beside its add form. Keep the count, contact page and all current records, keys and draft.',
  'Include a small delivery status in the main view using the granted shipping.list read tool. It returns {packages:[{name}]}. Show the first package name. Keep the existing functionality usable when disconnected.',
  'Undo only the delivery feature. Remove its query and display, preserving the previous split view, input, KPI, records and contacts.'
]

// These checkpoints are generated source only. The evaluator supplies the
// same private unsaved draft and extra record in live and offline runs.
export async function checkTurn(options,index){
  const {root,replay,out,stats}=options
  const id="crm",file=`journey-${index+1}.json`
  const row=stats.turns[index]
  await withReviewer(options,async request=>{
    const call=async(name,args={})=>(await request(name,args)).structuredContent
    if(replay){
      const {source,files}=JSON.parse(await readFile(join(replay,file),"utf8"))
      const {revision}=await call("get_canvas")
      await call(index?"update_app":"create_app",{...(index?{id}:{}),source,files,revision})
    }
    const saved=await call("get_app",{id})
    if(out) await writeFile(join(out,file),JSON.stringify(saved,null,2))
    const db=new DatabaseSync(join(root,"state.sqlite"))
    const checks=row.checks={}
    try{
      if(index===0){
        db.prepare("INSERT INTO app_crm__companies(id,name) VALUES(97,'River & Oak')").run()
        await call("update_state",{revision:saved.revision,id,state:{draft:"In progress α"}})
      }
      const names=()=>db.prepare("SELECT name FROM app_crm__companies ORDER BY name").all().map(r=>r.name)
      const expected=["Northwind","River & Oak",...(index>=2?["Acorn","Cedar"]:[])].sort()
      checks.records=JSON.stringify(names())===JSON.stringify(expected)
      const migrations=saved.files.filter(f=>f.path.startsWith("migrations/"))
      checks.migrations=migrations.length>=Math.min(index+1,3) && (options.previous??[]).every(old=>migrations.some(f=>f.path===old.path && f.content===old.content))
      options.previous=migrations
      if(index) checks.relationship=db.prepare("PRAGMA foreign_key_list(app_crm__contacts)").all().some(f=>f.table==="app_crm__companies" && f.to==="id")
      const counter=await call("get_app",{id:"counter"})
      checks.unrelated=counter.source===options.counter && (await call("get_state",{id:"counter"})).state.count===37
      const {widget}=await call("render_app",{id,fixtures:{queries:{}}})
      const detail=JSON.stringify(widget.detail)
      checks.draft=widget.state.draft==="In progress α" && detail.includes('"input":"draft"')
      checks.list=expected.every(n=>detail.includes(n))
      const steps=[{action:"onClick:add",state:{draft:"Orchid"},expectText:"Orchid"}]
      if(index) steps.push({action:"onClick:contacts",expectText:"Ivy"})
      try{
        const result=await call("test_workflow",{id,steps})
        checks.actions=result.widget.state.draft==="" && (!index || JSON.stringify(result.widget.detail).includes("Northwind"))
      }catch(e){checks.actions=false;row.actionError=e.message.slice(0,180)}
      checks.rollback=!names().includes("Orchid")
      if(index) checks.linked=saved.files.some(f=>f.path.startsWith("pages/"))
      if(index>=2) checks.count=detail.includes('"kpi"') && detail.includes("4")
      if(index>=3) checks.split=splitView(widget.detail)
      if(index===4){
        const {stdout}=await promisify(execFile)(app,["--tools",options.config,"--compile-workspace",root],{timeout:15000})
        checks.integration=JSON.stringify(JSON.parse(stdout).widgets.find(w=>w.id===id).detail).includes("Orchid parcel")
      }
      if(index===5) checks.undo=![saved.source,...saved.files.map(f=>f.content)].some(s=>/\bshipping\b|\bquery\s*\(/.test(s))
      row.layouts={}
      for(const width of [420,1080]){
        const args={id,width,height:760,fixtures:{queries:{}}}
        row.layouts[width]=await call("audit_app",args)
        if(out){
          const image=await request("screenshot_app",args)
          await writeFile(join(out,`journey-${index+1}-${width}.png`),Buffer.from(image.content[0].data,"base64"))
        }
      }
    }finally{db.close()}
    stats.checks["turn"+(index+1)]=Object.values(checks).every(Boolean)
  })
}
