// Opt-in: each case sends a prompt to a real ACP model. No user workspace.
import {spawn,execFile} from "node:child_process"
import {mkdtemp,mkdir,writeFile,rm,readFile,glob} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join,basename} from "node:path"
import {createInterface} from "node:readline"
import {createServer} from "node:http"
import {promisify} from "node:util"
import {DatabaseSync} from "node:sqlite"
import {app} from "./native.mjs"
import {flows,fixture,checkFlow,withReviewer} from "./benchmark-flows.mjs"
import {journey,checkTurn} from "./benchmark-journey.mjs"
import {studioNames,studio,reviewStudio} from "./benchmark-studio.mjs"

const run=promisify(execFile)
const replay=process.env.ADRIA_BENCH_REPLAY
const out=process.env.ADRIA_BENCH_OUT
const model=replay?"replay":process.env.ADRIA_MODEL
const command=JSON.parse(process.env.ADRIA_ACP??'["opencode","acp"]')
const seed=`export default function Counter({ui,state}) {
  return ui.column(ui.text("Items: "+state.count),ui.button("Add").onClick(()=>state.count++))
}
export const defaults = {"count":0}`
const draft=`export default function Draft({ui,state}) {
  return ui.column(ui.input("text").label("Draft"),ui.button("Save").key("save").onClick(()=>state.saved=state.text),ui.text(state.saved))
}
export const defaults = {"text":"","saved":"","untouched":0}`
const board="Build a Linear issue board (id board) using the granted linear.issues read tool. Its response is {issues:[{id,title,status,assignee,priority}]}. Show all issues on opening, searchable, grouped by status, with details on click, continuous scrolling, draggable cards and draggable column headers. Keep moves local. "
const tasks={
  ...Object.fromEntries(studioNames.map(name=>[name,studio(name).prompts])),
  journey,
  ...flows,
  kanban:board+"Use ui.kanban.",
  custom:board+"Compose custom cards and columns without ui.kanban or its compact bound alias.",
  crm:"Build CRM (id crm), with SQLite companies and contacts linked by a foreign key. Seed a company named Northwind and one contact, show the company on the first screen and add an interactive contact form.",
  issues:"Create Issues (id issues) listing Linear issue titles in a searchable table. Discover the granted linear.issues read tool, use query and provide a refresh button. Its response is an object with an issues array of {id,title}.",
  finance:"Build Budget (id budget), a personal finance tracker backed by a SQLite expenses table. Seed three months of data. Include a monthly bar chart and an interactive form to add an expense.",
  edit:"Modify the existing Counter in place. Preserve the live count and Add action, and add a button labeled Reset that resets count to 0.",
  repair:"Diagnose the existing Counter. It fails to render. Fix the invalid modifier in place while keeping the count, Items label and Add action."
}
const selected=process.argv.slice(2)
const passed=checks=>Object.keys(checks).length>0 && Object.values(checks).every(Boolean)
if(!model || !selected.length || selected.some(k=>!Object.hasOwn(tasks,k) || replay && !["kanban","custom","journey",...studioNames].includes(k) && !Object.hasOwn(flows,k))) {
  console.error("ADRIA_MODEL=provider/model node scripts/benchmark-agents.mjs "+Object.keys(tasks).join(" "))
  process.exit(2)
}

async function turn(cwd,root,config,prompt,stats,verify) {
  const policy=[{action:"*",resource:"*",effect:"deny"},{action:"adria_*",resource:"*",effect:"allow"}]
  if(command[0]==="opencode") await writeFile(join(cwd,"opencode.json"),JSON.stringify({
    model,default_agent:"adria",permissions:policy,agents:{adria:{mode:"primary",permissions:policy}}
  }))
  const child=spawn(command[0],command.slice(1),{cwd,stdio:["pipe","pipe","ignore"],detached:false})
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  const send=x=>child.stdin.write(JSON.stringify({jsonrpc:"2.0",...x})+"\n")
  const timer=setTimeout(()=>child.kill(),300000)
  child.stdin.on("error",()=>{})
  let seq=0
  const calls=new Map()
  async function request(method,params) {
    send({id:++seq,method,params})
    for(;;) {
      const {done,value}=await lines.next()
      if(done) throw Error("ACP disconnected or timed out")
      const msg=JSON.parse(value)
      if(msg.method && msg.id!=null) {
        send({id:msg.id,...(msg.method==="session/request_permission"
          ?{result:{outcome:{outcome:"cancelled"}}}:{error:{code:-32601,message:"Unsupported"}})})
      } else if(msg.method==="session/update") {
        const u=msg.params.update
        if(u.sessionUpdate==="tool_call") {
          stats.calls++
          const tool=u.title?.split(/[\s(]/)[0]??"unknown"
          calls.set(u.toolCallId,stats.trace.length)
          stats.trace.push(tool)
        }
        const i=calls.get(u.toolCallId)
        if(i!==undefined){
          const tool=stats.trace[i].split(":")[0]
          // Keep lookup names and failure locations, not prompts or tool bodies.
          const subject=/get_guide$/.test(tool)?u.rawInput?.topic:
            /describe_component$|get_example$/.test(tool)?u.rawInput?.name:
            /describe_tool$/.test(tool)?u.rawInput?.path:undefined
          if(typeof subject==="string") stats.trace[i]=tool+":"+subject.slice(0,80)
          if(u.rawInput?.fixtures && !stats.fixtureCalls.includes(i+1)) stats.fixtureCalls.push(i+1)
          if(u.status==="failed"){
            stats.failures++
            stats.failedCalls.push(i+1)
          }
        }
      } else if(msg.id===seq) {
        if(msg.error) throw Error(`${method}: ${msg.error.message.slice(0,200)}`)
        return msg.result
      }
    }
  }
  try {
    await request("initialize",{protocolVersion:1,clientCapabilities:{}})
    const {sessionId,configOptions=[]}=await request("session/new",{cwd,mcpServers:[
      {name:"adria",command:app,args:["--mcp","--agent","--workspace",root,"--tools",config],env:[]}
    ]})
    const opt=configOptions.find(o=>o.category==="model")
    if(!opt) throw Error("Cannot verify ACP model selection")
    if(opt.currentValue!==model) {
      const reply=await request("session/set_config_option",{sessionId,configId:opt.id,value:model})
      if(!reply.configOptions.some(o=>o.id===opt.id && o.currentValue===model)) throw Error("Model unavailable")
    }
    for(const [index,text] of [prompt].flat().entries()){
      timer.refresh()
      const start=Date.now(),callsBefore=stats.calls,failedBefore=stats.failures
      const context=studioNames.includes(stats.name)?
        `Work on the disposable ${stats.name.slice(7)} app using only Adria MCP. ${index?"Keep earlier workflows and unsaved data.":"Read get_guide and get_canvas."} Validate, save and check your change. The read tool returns {records:[{id,name,owner,score}]}, query key feed; IDs can include spaces, slashes and Unicode. Keep the final reply short. `:
        "Use only the supplied Adria MCP tools. Read get_guide and get_canvas, validate_app before saving, and verify with render_app. Work directly on this disposable test workspace. "
      const reply=await request("session/prompt",{sessionId,prompt:[{type:"text",text:context+text}]})
      stats.stop=reply.stopReason
      stats.usage=reply.usage??null
      if(verify){
        stats.turns.push({usage:stats.usage,seconds:(Date.now()-start)/1000,calls:stats.calls-callsBefore,failures:stats.failures-failedBefore})
        await verify(index)
        if(out) await writeFile(join(out,stats.name+".report.json"),JSON.stringify(stats,null,2)+"\n")
      }
    }
  } finally {
    clearTimeout(timer)
    child.stdin.end()
    child.kill()
  }
}

// Exercise generated callbacks with a real query cache, always starting with
// the saved state. Only the local fixture is granted to this worker.
async function checkBoard(w,config,issues,stats) {
  const child=spawn(app,["--worker",config],{stdio:["pipe","pipe","inherit"]})
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  const timer=setTimeout(()=>child.kill(),30000)
  async function act(action,state=w.state){
    child.stdin.write(JSON.stringify({id:w.id,action,widgets:[{...w,state}],wait:action==="mount"})+"\n")
    const {value}=await lines.next()
    if(!value || value.startsWith("!")) throw Error(value||"Worker exited")
    const result=JSON.parse(value.slice(value.indexOf("{")))
    const [patch]=result.patches
    return {detail:patch.detail??w.detail,state:{...state,...patch.state},cardDialog:result.cardDialog}
  }
  function inspect(page) {
    let board,input,maxRows=-1
    function visit(node){
      if(!node || typeof node!=="object") return
      if(node.input) input??=node
      if(stats.name==="kanban" && node.kanban) board??=node
      if(stats.name==="custom" && node.lists) {
        const count=node.lists.reduce((sum,l)=>sum+l.items.length,0)
        if(count>maxRows) {board=node;maxRows=count}
      }
      if(!node.lists && !node.kanban) Object.values(node).forEach(visit)
    }
    visit(page.detail)
    const data=board?.kanban
    const columns=data?(data.columns??page.state[board.bind]):board?.lists
    const tasks=data?(data.tasks??page.state[data]):null
    const lanes=columns?.map(c=>tasks?tasks.filter(t=>t.column===c.id):c.items)??[]
    return {board,input,lanes,ids:columns?.map(c=>c.id)}
  }
  try {
    const {board,input,lanes,ids}=inspect(await act("mount"))
    const titles=new Set(JSON.stringify(lanes).match(/Sync issue \d+/g))
    const checks=stats.checks={id:w.id==="board",shape:!!board,all:lanes.flat().length===issues.length && issues.every(i=>titles.has(i.title))}
    if(!board || !checks.all) return
    stats.virtual=!!board.lists?.some(l=>l.template)
    const search=input?.onChange??input?.onSubmit
    if(search) {
      const filtered=inspect(await act(search.script,{...w.state,[input.input]:"Sync issue 180"})).lanes.flat()
      checks.search=filtered.length===1 && JSON.stringify(filtered).includes("Sync issue 180")
    } else checks.search=false
    const click=board.onItemClick??board.onCardClick??lanes[0][0]?.onClick
    const opened=click && await act(click.script+(board.onItemClick?":0:0":board.onCardClick?":0":""))
    checks.details=!!opened?.cardDialog || !!opened && JSON.stringify(opened.state)!==JSON.stringify(w.state)
    const move=board.onMove??board.onCardMove
    if(move){
      const moved=inspect(await act(move.script+":0:0:1:0"))
      const title=JSON.stringify(lanes[0][0]).match(/Sync issue \d+/)?.[0]
      checks.cards=!!title && moved.lanes[0]?.length===lanes[0].length-1 &&
        JSON.stringify(moved.lanes[1]?.[0]??null).includes(title)
    } else checks.cards=false
    checks.columns=!!board.onColumnMove && inspect(await act(board.onColumnMove.script+":0:1")).ids?.[1]===ids[0]
  } finally {
    clearTimeout(timer)
    child.stdin.end()
    child.kill()
  }
}

async function benchmark(name) {
  const cwd=await mkdtemp(join(tmpdir(),"adria-bench-"))
  const root=join(cwd,"team"), config=join(cwd,"tools.json"), initial=join(cwd,"initial.js")
  const stats={name,model,harness:replay?"offline":basename(command[0]),started:new Date().toISOString(),
    calls:0,failures:0,failedCalls:[],fixtureCalls:[],passed:false,trace:[]}
  const isBoard=name==="kanban" || name==="custom"
  const flow=studioNames.includes(name)?studio(name):name==="journey"?fixture("recovery"):Object.hasOwn(flows,name)?fixture(name):null
  const issues=Array.from({length:180},(_,i)=>({id:`LIN-${i+1}`,title:`Sync issue ${i+1}`,status:["Inbox","Doing","Done"][i%3],assignee:"Ana",priority:"High"}))
  const start=Date.now()
  const server=createServer((req,res)=>{
    if(flow) return flow.handle(req,res)
    res.writeHead(200,{"Content-Type":"application/json"})
    res.end(JSON.stringify({issues:isBoard?issues:[{id:"LIN-12",title:"Test inbox sync"}]}))
  })
  try {
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve))
    const api={linear:{issues:{url:`http://127.0.0.1:${server.address().port}/issues`,inputSchema:{type:"object",properties:{}}}}}
    const grants=flow?.config(`http://127.0.0.1:${server.address().port}`)??(name==="issues"||isBoard?{api,apps:{"*":{read:["linear.issues"]},[isBoard?"board":"issues"]:{read:["linear.issues"]}}}:{apps:{}})
    if(name==="journey") grants.apps={crm:{read:["shipping.list"]},counter:{}}
    await writeFile(config,JSON.stringify(grants))
    if(replay && isBoard) {
      const [widget]=JSON.parse(await readFile(join(replay,name+".json"),"utf8")).widgets
      await checkBoard(widget,config,issues,stats)
      stats.passed=passed(stats.checks)
      return stats
    }
    const existing=["edit","repair","draft","journey"].includes(name)
    if(existing) await writeFile(initial,name==="draft"?draft:seed)
    await run(app,["--init-workspace",root,...(existing?[initial]:[])],{cwd})
    if(existing) {
      const db=new DatabaseSync(join(root,"state.sqlite"))
      const state=name==="draft"?{text:"Résumé in progress",saved:"Previous",untouched:37}:{count:37}
      try{db.prepare("UPDATE app_state SET state=? WHERE id=?").run(JSON.stringify(state),name==="draft"?"draft":"counter")}
      finally{db.close()}
      if(name==="repair") await writeFile(join(root,"apps/counter/index.js"),seed.replace("state.count),","state.count).missingModifier(true),"))
    }
    if(studioNames.includes(name)){
      const length=Number(process.env.ADRIA_STUDIO_TURNS??flow.prompts.length)
      if(!Number.isInteger(length)||length<1||length>flow.prompts.length) throw Error("Invalid studio turn count")
      stats.turns=[]
      stats.checks={}
      const options={root,config,stats,replay,out,name,flow}
      if(replay) for(let index=0;index<length;index++){stats.turns.push({});await reviewStudio(options,index)}
      else {
        const base=process.env.ADRIA_STUDIO_BASE
        if(base){
          const restore=Number(process.env.ADRIA_STUDIO_RESTORE??1)
          if(!Number.isInteger(restore)||restore<1||restore>=length) throw Error("Restore fewer turns than the requested studio length")
          options.replay=base
          for(let i=0;i<restore;i++){
            stats.turns.push({restored:true})
            await reviewStudio(options,i)
          }
          options.replay=null
        }
        const start=stats.turns.length
        await turn(cwd,root,config,flow.prompts.slice(start,length),stats,index=>reviewStudio(options,index+start))
      }
      stats.passed=stats.turns.length===length && passed(stats.checks)
      return stats
    }
    if(name==="journey"){
      stats.turns=[]
      stats.checks={}
      const counter=await withReviewer({root,config},async call=>(await call("get_app",{id:"counter"})).structuredContent.source)
      const options={root,config,stats,replay,out,counter}
      if(replay) for(const index of journey.keys()){stats.turns.push({});await checkTurn(options,index)}
      else await turn(cwd,root,config,journey,stats,index=>checkTurn(options,index))
      stats.passed=stats.turns.length===journey.length && passed(stats.checks)
      return stats
    }
    if(replay) {
      await checkFlow({name,flow,root,config,replay,out,stats})
      stats.passed=passed(stats.checks)
      return stats
    }
    await turn(cwd,root,config,tasks[name],stats)
    if(process.env.ADRIA_BENCH_OUT) {
      const files={}
      for await(const path of glob("apps/**/*.js",{cwd:root})) files[path.replaceAll("\\","/")]=await readFile(join(root,path),"utf8")
      await writeFile(join(process.env.ADRIA_BENCH_OUT,name+".sources.json"),JSON.stringify(files,null,2))
    }
    const {stdout}=await run(app,["--tools",config,"--compile-workspace",root],{cwd,timeout:30000})
    const w=JSON.parse(stdout).widgets[0]
    if(!w) throw Error("No app saved")
    const detail=JSON.stringify(w.detail)
    const db=new DatabaseSync(join(root,"state.sqlite"),{readOnly:true})
    try {
      const sql=q=>db.prepare(q).all()
      const checks={
        crm:()=>[w.id==="crm",sql("PRAGMA foreign_key_list(app_crm__contacts)").some(x=>x.table==="app_crm__companies"),/Northwind/.test(detail),/onClick|onSubmit/.test(detail)],
        issues:()=>[w.id==="issues",/Test inbox sync/.test(detail),/table/.test(detail),/input/.test(detail),/refresh/i.test(detail)],
        finance:()=>[w.id==="budget",sql("SELECT count(*) n FROM app_budget__expenses")[0].n>=3,/"bars"|"chart"|"stackedBars"/.test(detail),/onClick|onSubmit/.test(detail)],
        edit:()=>[w.id==="counter",w.state.count===37,/Reset/.test(detail),/Add/.test(detail)],
        repair:()=>[w.id==="counter",w.state.count===37,/Items/.test(detail),/Add/.test(detail)]
      }
      if(process.env.ADRIA_BENCH_OUT) await writeFile(join(process.env.ADRIA_BENCH_OUT,name+".json"),stdout)
      if(flow) await checkFlow({name,flow,root,config,out,stats})
      else if(isBoard) await checkBoard(w,config,issues,stats)
      else stats.checks=checks[name]()
      stats.passed=passed(stats.checks)
    } finally {db.close()}
  } catch(e) {stats.error=e.message.slice(0,240)}
  finally {
    server.close()
    await rm(cwd,{recursive:true,force:true,maxRetries:4})
    stats.seconds=(Date.now()-start)/1000
  }
  return stats
}
if(out) await mkdir(out,{recursive:true})
for(const name of selected) {
  const stats=await benchmark(name)
  console.log(JSON.stringify(stats))
  if(out) await writeFile(join(out,name+".report.json"),JSON.stringify(stats,null,2)+"\n")
  if(!stats.passed) process.exitCode=1
}
