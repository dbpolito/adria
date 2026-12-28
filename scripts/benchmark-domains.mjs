// Regression probes for the studio run recorded in docs/development.md.
// These names belong to that generation. A different app may expose the
// same feature under a different key; report the mismatch for human review.
import assert from "node:assert/strict"
import {execFile} from "node:child_process"
import {mkdtemp,readFile,rm,writeFile} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {promisify} from "node:util"
import {withReviewer} from "./benchmark-flows.mjs"
import {studio,studioNames} from "./benchmark-studio.mjs"
import {app} from "./native.mjs"

const click=(key,state,expectText)=>({action:"onClick:"+encodeURIComponent(key),state,expectText})
const text=widget=>JSON.stringify(widget.detail)
function find(node,predicate){
  if(!node || typeof node!=="object") return
  if(predicate(node)) return node
  for(const child of Object.values(node)){
    const found=find(child,predicate)
    if(found) return found
  }
}
const probes={
  async warehouse({run,render,first}){
    const stock=await run(click("receive",{units:"5"},"Balance: 17"),click("sell",{units:"4"},"Balance: 13"))
    assert.equal(stock.state.changes.find(item=>item.id===first.id).qty,13)
    assert.doesNotMatch(text(await render({units:"13"})),/onClick:sell/)
    assert.match(text(await render({units:"12"})),/onClick:sell/)
  },
  async clients({run,first}){
    const form=await run(click("addContact"))
    const action=find(form.detail,node=>node.input==="email")?.onSubmit?.script
    assert.ok(action,"Missing email submission")
    const submit=email=>({action,state:{person:"Lee Example",email}})
    const saved=await run(click("addContact"),submit("lee@example.org"))
    assert.ok(saved.state.people.some(p=>p.company===first.id && p.email==="lee@example.org"))
    const rejected=await run(click("addContact"),submit("bad"))
    assert.equal(rejected.state.people.length,0)
  },
  async agenda({run,render,first}){
    const result=await run(click("repeatWeekly"),click("saveWeekly",{repeatUntil:"2027-01-04"}),
      click("nextWeek",undefined,first.name),click("nextWeek"))
    assert.equal(result.state.weekIndex,2)
    assert.ok(!text(result).includes(first.name))
    const invalid=await render({editSeries:first.id,repeatUntil:"2027-02-30"})
    assert.doesNotMatch(text(invalid),/onClick:saveWeekly/)
  },
  async support({run}){
    const result=await run(click("sendReply",{reply:"Local reply 123"},"Local reply 123"),
      click("resolve",undefined,"onClick:reopen"),click("reopen",undefined,"onClick:resolve"))
    assert.equal(result.state.reply,"")
    assert.match(text(result),/Local reply 123/)
  },
  async linear({run,first}){
    const result=await run({action:"onCardMove:board:0:0:1:0"})
    assert.equal(result.state.changes.find(c=>c.id===first.id)?.column,"Ready")
    assert.equal(result.state.order[0],first.id)
    assert.ok(!text(result).includes("Move a card to record"))
  },
  async projects({run}){
    const fields={title:"Deliver",owner:"Lee",due:"2027-01-04",dep:1,percent:100}
    const blocked=await run(click("addMilestone"),click("saveMilestone",fields))
    assert.match(blocked.state.issue,/Complete the dependency/)
    assert.equal(blocked.state.plans.length,0)
    const saved=await run(click("addMilestone"),click("saveMilestone",{...fields,dep:0}))
    assert.match(JSON.stringify(saved.state.plans),/Deliver/)
  },
  async wallet({run,render}){
    const csv="id,name,owner,score\r\nnew-001,Parking,Ana,12.34"
    const saved=await run(click("importCsv",{csv}))
    assert.equal(saved.state.imported,1)
    assert.equal(saved.state.csv,"")
    assert.match(text(saved),/1,?884\.34/)
    const invalid=await render({csv:csv+"9"})
    assert.doesNotMatch(text(invalid),/onClick:importCsv/)
    assert.match(text(invalid),/decimal places/)
  },
  async github({run,first}){
    const review=click("review-"+first.id)
    assert.deepEqual((await run(review)).state.reviewed,[first.id])
    assert.deepEqual((await run(review,review)).state.reviewed,[])
  },
  async operations({run,first}){
    const ack=click("ack-"+first.id)
    assert.deepEqual((await run(ack)).state.acknowledged,[first.id])
    assert.deepEqual((await run(ack,click("undoAck-"+first.id))).state.acknowledged,[])
  },
  async library({run,first}){
    const result=await run(click("saveVersion-"+first.id))
    const restore=find(result.detail,node=>node.key==="restore-1")
    assert.ok(restore,"Missing version restore action")
    assert.match(JSON.stringify(restore),/"confirm":"Restore version/)
  }
}

async function check(dir,name){
  const flow=studio(name)
  const {id,records}=flow
  const {source,files}=JSON.parse(await readFile(join(dir,name+"-21.json"),"utf8"))
  const temp=await mkdtemp(join(tmpdir(),"adria-domain-"))
  const root=join(temp,"test"),config=join(temp,"tools.json")
  try{
    await writeFile(config,'{"apps":{}}')
    await promisify(execFile)(app,["--init-workspace",root])
    return await withReviewer({root,config},async request=>{
      const call=async(name,args)=>(await request(name,args)).structuredContent
      const {revision}=await call("create_app",{source,files,revision:1})
      const fixtures={tools:[id+".list"],queries:{feed:{data:{records}}}}
      const cold=await call("measure_app",{id,fixtures})
      const render=async state=>(await call("render_app",{id,state,fixtures})).widget
      const run=async(...steps)=>(await call("test_workflow",{id,fixtures,steps})).widget
      const before=await render()
      await probes[id]({run,render,first:records[0]})
      assert.equal((await call("get_canvas",{})).revision,revision)
      assert.deepEqual((await render()).state,before.state)
      const layouts={}
      for(const width of [390,1280]){
        const {warnings,hints,mountMicros}=await call("audit_app",{id,fixtures,width,height:900})
        layouts[width]={warnings,hints,mountMicros}
      }
      return {coldMountMicros:cold.mountMicros,layouts}
    })
  }finally{await rm(temp,{recursive:true,force:true,maxRetries:4})}
}

const [dir,...names]=process.argv.slice(2)
if(!dir || names.some(name=>!studioNames.includes(name))) throw Error("Usage: node scripts/benchmark-domains.mjs SNAPSHOT_DIR [studio-…]")
for(const name of names.length?names:studioNames){
  try{console.log(JSON.stringify({name,passed:true,...await check(dir,name)}))}
  catch(error){
    process.exitCode=1
    console.log(JSON.stringify({name,passed:false,error:error.message.slice(0,220)}))
  }
}
