// Opt-in: each case sends a prompt to a real ACP model. No user workspace.
import {spawn,execFile} from "node:child_process"
import {mkdtemp,writeFile,rm} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {createInterface} from "node:readline"
import {createServer} from "node:http"
import {promisify} from "node:util"
import {DatabaseSync} from "node:sqlite"
import {app} from "./native.mjs"

const run=promisify(execFile)
const model=process.env.ADRIA_MODEL
const command=JSON.parse(process.env.ADRIA_ACP??'["opencode","acp"]')
const seed=`export default function Counter({ui,state}) {
  return ui.column(ui.text("Items: "+state.count),ui.button("Add").onClick(()=>state.count++))
}
export const defaults = {"count":0}`
const tasks={
  crm:"Build CRM (id crm), with SQLite companies and contacts linked by a foreign key. Seed a company named Northwind and one contact, show the company on the first screen and add an interactive contact form.",
  issues:"Create Issues (id issues) listing Linear issue titles in a searchable table. Discover the granted linear.issues read tool, use query and provide a refresh button. Its response is an object with an issues array of {id,title}.",
  finance:"Build Budget (id budget), a personal finance tracker backed by a SQLite expenses table. Seed three months of data. Include a monthly bar chart and an interactive form to add an expense.",
  edit:"Modify the existing Counter in place. Preserve the live count and Add action, and add a button labeled Reset that resets count to 0.",
  repair:"Diagnose the existing Counter. It fails to render. Fix the invalid modifier in place while keeping the count, Items label and Add action."
}
const selected=process.argv.slice(2)
if(!model || !selected.length || selected.some(k=>!Object.hasOwn(tasks,k))) {
  console.error("ADRIA_MODEL=provider/model node scripts/benchmark-agents.mjs "+Object.keys(tasks).join(" "))
  process.exit(2)
}

async function turn(cwd,root,config,prompt,stats) {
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
        if(u.sessionUpdate==="tool_call") stats.calls++
        if(u.sessionUpdate==="tool_call_update" && u.status==="failed") stats.failures++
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
    const reply=await request("session/prompt",{sessionId,prompt:[{type:"text",text:
      "Use only the supplied Adria MCP tools. Read get_guide and get_canvas, validate_app before saving, and verify with render_app. Work directly on this disposable test workspace. "+prompt}]})
    stats.stop=reply.stopReason
    stats.usage=reply.usage??null
  } finally {
    clearTimeout(timer)
    child.stdin.end()
    child.kill()
  }
}

async function benchmark(name) {
  const cwd=await mkdtemp(join(tmpdir(),"adria-bench-"))
  const root=join(cwd,"team"), config=join(cwd,"tools.json"), counter=join(cwd,"counter.js")
  const stats={name,model,calls:0,failures:0,passed:false}
  const start=Date.now()
  const server=createServer((req,res)=>{
    res.writeHead(200,{"Content-Type":"application/json"})
    res.end(JSON.stringify({issues:[{id:"LIN-12",title:"Test inbox sync"}]}))
  })
  try {
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve))
    const api={linear:{issues:{url:`http://127.0.0.1:${server.address().port}/issues`,inputSchema:{type:"object",properties:{}}}}}
    await writeFile(config,JSON.stringify(name==="issues"?{api,apps:{"*":{read:["linear.issues"]},issues:{read:["linear.issues"]}}}:{apps:{}}))
    const existing=name==="edit" || name==="repair"
    await writeFile(counter,seed)
    await run(app,["--init-workspace",root,...(existing?[counter]:[])],{cwd})
    if(existing) {
      const db=new DatabaseSync(join(root,"state.sqlite"))
      db.prepare("UPDATE app_state SET state=? WHERE id='counter'").run('{"count":37}')
      db.close()
      if(name==="repair") await writeFile(join(root,"apps/counter/index.js"),seed.replace("state.count),","state.count).missingModifier(true),"))
    }
    await turn(cwd,root,config,tasks[name],stats)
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
      stats.checks=checks[name]()
      stats.passed=stats.checks.every(Boolean)
      if(process.env.ADRIA_BENCH_OUT) await writeFile(join(process.env.ADRIA_BENCH_OUT,name+".json"),stdout)
    } finally {db.close()}
  } catch(e) {stats.error=e.message.slice(0,240)}
  finally {server.close();await rm(cwd,{recursive:true,force:true,maxRetries:4})}
  stats.seconds=(Date.now()-start)/1000
  console.log(JSON.stringify(stats))
  if(!stats.passed) process.exitCode=1
}
for(const name of selected) await benchmark(name)
