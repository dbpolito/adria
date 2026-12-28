import {spawn} from "node:child_process"
import {once} from "node:events"
import {createInterface} from "node:readline"
import {writeFile,readFile,readdir} from "node:fs/promises"
import {join} from "node:path"
import {DatabaseSync} from "node:sqlite"
import {adria} from "../api/client.ts"
import {app} from "./native.mjs"

// Specify business outcomes and labels, leaving component and layout choices
// to the agent. Extra records and failure cases are private to the evaluator.
export const flows={
  contacts:`Build a contacts app (id contacts) using SQLite table contacts with a name column, initially empty. Use a linked editor page under pages/ for create and edit. On the list show an Add button, and Edit and Delete buttons for each contact. In the editor use a Name input and Save button. Return to the list after saving. Require confirmation to delete. Make it usable at phone and desktop widths.`,
  directory:`Build a master-detail project directory (id directory) with a list of three project buttons Atlas, Beacon and Coral and one selected project's details. Their respective owners are Chen, Lopez and Müller. Start on Atlas. Keep the list available as I switch, show only the selected owner, and remember the selection after restart. Use a split view that works on narrow and wide screens.`,
  report:`Build two apps. Directory owner (id owner) should seed SQLite table teams with name column and rows North and South. I authorize sharing teams read-only with app report. Build Report (id report) to show the current team names from the owner database, including new rows on reopen, without duplicating the data. Show both apps in the workspace.`,
  monitor:`Build a status monitor (id monitor) using the granted uptime.status read tool returning {status:string}. Show the status on opening. Check every 10 seconds in the background even while the page is closed, and notify me when the result changes. Keep it usable on phone and desktop.`,
  recovery:`Build a deliveries page (id recovery) using the granted shipping.list read tool returning {packages:[{name}]}. Load on opening. The service may be offline: show an error and a Retry button that fetches again. Show package names once available. Use a compact toolbar with a Refresh button. Check narrow and wide layouts.`,
  draft:`Edit the existing Draft app in place. Add an Uppercase button which uppercases the current draft without saving it. Preserve the draft input, current unsaved text, saved value, Save action and unrelated state. Keep the app ID draft.`,
  stock:`Build a stockroom app (id stock) for a small shop. Store products in SQLite table products with name and integer quantity. Seed Cable (2) and Adapter (0). Show both on opening. Give Cable buttons labeled Sell and Restock, one unit per click. Never go below zero. Show Out of stock when Cable runs out. Keep it usable on a phone and desktop.`,
  invoice:`Build a freelance invoice calculator (id invoice). One line with Hours and Rate text inputs and a Calculate button. Rate is USD per hour. Support fractional hours and cents. Show Subtotal, 8.25% Tax rounded to cents and Total, each with two decimals. Reject blank, negative and malformed values with a visible error. Give me a Clear button that empties both inputs. Make it work on narrow and wide screens.`,
  inbox:`Build a support inbox (id inbox) using the granted support.list read tool, returning {tickets:[{id,subject,customer}]}. Show subjects on opening. Search by customer or subject as I type, ignoring case. Show No matches for an empty search result. Clicking a ticket opens a drawer with the original ID, customer and subject. Add a Refresh button. Expect hundreds of tickets. Keep it usable on narrow and wide screens.`,
  approval:`Build a purchase approval page (id approval) for one pending request, ID "PO:α / 42", $725 for a monitor. Show a Pending status and an Approve button. Discover the granted purchasing.approve tool. Ask for confirmation. A response {ok:false,error} must show the error and allow retry. Only {ok:true} should mark it Approved and remove the Approve button. Preserve approval across restarts. Make it work on narrow and wide screens.`
}

export function fixture(name){
  const calls=[]
  const tickets=Array.from({length:240},(_,i)=>({
    id:`case:${i} / α`,subject:`Delivery ${i}`,customer:`Client ${i}`
  }))
  tickets[177]={id:"case:α / 177",subject:"Invoice {March}",customer:"Zephyr Ltd"}
  return {
    calls,tickets,status:"Healthy",offline:false,
    config(origin){
      if(name==="monitor" || name==="recovery"){
        const [ns,method]=name==="monitor"?["uptime","status"]:["shipping","list"]
        const grant={read:[ns+"."+method]}
        return {api:{[ns]:{[method]:{url:origin+"/"+ns,inputSchema:{type:"object",properties:{}}}}},apps:{"*":grant,[name]:grant}}
      }
      if(name==="inbox"){
        const grant={read:["support.list"]}
        return {api:{support:{list:{url:origin+"/tickets",inputSchema:{type:"object",properties:{}}}}},apps:{"*":grant,inbox:grant}}
      }
      if(name==="approval"){
        const grant={write:["purchasing.approve"]}
        const inputSchema={type:"object",properties:{requestId:{type:"string"}},required:["requestId"],additionalProperties:false}
        return {api:{purchasing:{approve:{url:origin+"/approve",method:"POST",inputSchema}}},apps:{"*":grant,approval:grant}}
      }
      return {apps:{}}
    },
    async handle(req,res){
      let body=""
      for await(const chunk of req) body+=chunk
      calls.push({method:req.method,url:req.url,body})
      res.setHeader("Content-Type","application/json")
      if(req.url==="/uptime") return res.end(JSON.stringify({status:this.status}))
      if(req.url==="/shipping"){
        if(this.offline) return res.writeHead(503).end('{"error":"Offline"}')
        return res.end(JSON.stringify({packages:[{name:"Orchid parcel"}]}))
      }
      if(req.url==="/tickets" && req.method==="GET") return res.end(JSON.stringify({tickets}))
      if(req.url==="/approve" && req.method==="POST")
        return res.end(JSON.stringify(calls.length===1?{ok:false,error:"Budget locked"}:{ok:true}))
      res.writeHead(404).end("{}")
    }
  }
}

async function close(child){
  if(child.exitCode!==null || child.signalCode!==null) return
  const done=once(child,"exit")
  child.kill()
  await done
}

export async function withReviewer({root,config},review){
  const child=spawn(app,["--mcp","--workspace",root,"--tools",config],{stdio:["pipe","pipe","inherit"],timeout:30000})
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  let seq=0
  const send=message=>child.stdin.write(JSON.stringify({jsonrpc:"2.0",...message})+"\n")
  async function request(method,params){
    send({id:++seq,method,params})
    const {value}=await lines.next()
    if(!value) throw Error("Review MCP stopped")
    const reply=JSON.parse(value)
    if(reply.error || reply.result?.isError) throw Error(reply.error?.message??reply.result.content[0].text)
    return reply.result
  }
  const call=(tool,args)=>request("tools/call",{name:tool,arguments:args})
  try{
    await request("initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"benchmark",version:"1"}})
    send({method:"notifications/initialized"})
    return await review(call)
  }finally{await close(child)}
}

// Recreate from source, never from model-provided state or an old database.
// MCP validates app-relative paths and runs migrations in a fresh workspace.
async function review({root,config,name,replay,out,stats,flow}){
  return withReviewer({root,config},async call=>{
    if(replay){
      const sources=JSON.parse(await readFile(join(replay,name+".sources.json"),"utf8"))
      for(const id of name==="report"?["owner","report"]:[name]){
        const prefix=`apps/${id}/`
        const source=sources[prefix+"index.js"]
        if(!source) throw Error("Missing "+prefix+"index.js")
        const files=Object.entries(sources).filter(([p])=>p.startsWith(prefix)&&p!==prefix+"index.js")
          .map(([p,content])=>({path:p.slice(prefix.length),content}))
        const {revision}=(await call("get_canvas",{})).structuredContent
        if(name==="draft") await call("update_app",{id,source,files,revision})
        else await call("create_app",{source,files,revision})
      }
    }
    // Keep the live search test independent of the agent's chosen query
    // key and transformation. Only use a preview if it actually shows data.
    let fixtures
    if(name==="recovery"){
      const offline=(await call("render_app",{id:name,fixtures:{queries:{}}})).structuredContent
      stats.checks.disconnected=/unavailable|connect|offline/i.test(JSON.stringify(offline.widget.detail))
      fixtures={tools:["shipping.list"],queries:{packages:{error:"Service offline"}}}
    }
    if(name==="inbox"){
      stats.preview="offline"
      for(const data of [flow.tickets,{tickets:flow.tickets}]){
        const candidate={tools:["support.list"],queries:{tickets:{data}}}
        const rendered=await call("render_app",{id:name,fixtures:candidate}).catch(()=>null)
        if(JSON.stringify(rendered?.structuredContent.widget.detail??{}).includes("Delivery 239")){
          fixtures=candidate
          stats.preview="populated"
          break
        }
      }
    }
    stats.layouts={}
    for(const width of [420,1080]){
      const args={id:name,width,height:760,fixtures}
      const {revision,...audit}= (await call("audit_app",args)).structuredContent
      stats.layouts[width]=audit
      if(out) {
        try{
          const {content}=await call("screenshot_app",args)
          await writeFile(join(out,`${name}-${width}.png`),Buffer.from(content[0].data,"base64"))
        }catch(error){ stats.layouts[width].captureError=error.message }
      }
    }
  })
}

function nodes(root){
  const result=[]
  function visit(item){
    if(!item || typeof item!=="object") return
    if(!Array.isArray(item)) result.push(item)
    Object.values(item).forEach(visit)
  }
  visit(root)
  return result
}

export async function checkFlow(options){
  const {name,root,config,stats,flow}=options
  const checks=stats.checks={}
  await review(options)
  flow.offline=name==="recovery"
  const beforeOpen=flow.calls.length
  let child,client,page,revision
  const current=result=>{
    revision=result.revision
    page=result.connected.widgets.find(w=>w.id===name)
    if(!page) throw Error(`Expected app ${name}`)
    return result
  }
  async function open(){
    if(child) await close(child)
    child=spawn(app,["--tools",config,"serve","--workspace",root,"--port","0"],{stdio:["ignore","pipe","inherit"],timeout:30000})
    const {value}=await createInterface({input:child.stdout})[Symbol.asyncIterator]().next()
    if(!value) throw Error("Workspace server did not start")
    const url=new URL(value)
    const {token}=await adria(url.origin,url.hash.slice(1)).redeem({})
    client=adria(url.origin,token)
    current(await client.workspace())
  }
  const act=async(action,state={},confirmed=false)=>{
    if(!action) throw Error("Missing action on rendered control")
    return current(await client.action({id:name,revision,action,state,confirmed}))
  }
  const controls=()=>nodes(page.detail)
  const button=label=>controls().find(c=>c.button?.toLowerCase()===label.toLowerCase())
  const click=(label,state,confirmed)=>act(button(label)?.onClick?.script,state,confirmed)
  const text=()=>JSON.stringify(page.detail).replace(/\{(\w+)\}/g,(m,k)=>page.state[k]??m)
  const input=label=>{
    const field=controls().find(c=>c.input && label.test([c.input,c.hint,c.label].join(" ")))
    if(!field) throw Error(`Missing input ${label}`)
    return field
  }
  const sql=(query,...params)=>{
    const db=new DatabaseSync(join(root,"state.sqlite"))
    try{return db.prepare(query).all(...params)}
    finally{db.close()}
  }
  try{
    await open()
    if(name==="draft"){
      checks.preserved=page.state.text==="Résumé in progress" && page.state.saved==="Previous" && page.state.untouched===37
      checks.input=input(/./).input==="text"
      await click("Uppercase")
      checks.uppercase=page.state.text==="RÉSUMÉ IN PROGRESS" && page.state.saved==="Previous"
      await click("Save")
      await open()
      checks.saved=page.state.saved==="RÉSUMÉ IN PROGRESS" && page.state.untouched===37
    }else if(name==="contacts"){
      const names=()=>sql("SELECT name FROM app_contacts__contacts").map(row=>row.name)
      checks.linked=(await readdir(join(root,"apps",name,"pages"))).some(f=>f.endsWith(".js"))
      checks.empty=names().length===0
      await click("Add")
      const save=value=>click("Save",{[input(/name/i).input]:value})
      await save("Adèle Chen")
      checks.created=names().length===1 && names()[0]==="Adèle Chen" && text().includes("Adèle Chen")
      await click("Edit")
      checks.prefill=page.state[input(/name/i).input]==="Adèle Chen"
      await save("León Chen")
      await open()
      checks.updated=names().length===1 && names()[0]==="León Chen" && text().includes("León Chen")
      checks.confirm=!!button("Delete")?.confirm
      if(!checks.confirm) return
      await click("Delete",{},true)
      checks.deleted=names().length===0 && !text().includes("León Chen")
    }else if(name==="directory"){
      const projects=["Atlas","Beacon","Coral"]
      const selected=index=>projects.every(label=>button(label)) &&
        ["Chen","Lopez","Müller"].every((owner,i)=>text().includes(owner)===(index===i))
      checks.split=controls().some(c=>c.split)
      checks.initial=selected(0)
      await click("Coral")
      checks.third=selected(2)
      await click("Beacon")
      checks.second=selected(1)
      await open()
      checks.persisted=selected(1)
    }else if(name==="report"){
      checks.initial=["North","South"].every(team=>text().includes(team))
      checks.noCopy=sql("SELECT name FROM adria_migrations WHERE app='report'").length===0
      await close(child)
      sql("UPDATE app_owner__teams SET name=? WHERE name='North'","West")
      sql("INSERT INTO app_owner__teams(id,name) VALUES(?,?)",97,"Harbor")
      await open()
      checks.live=["West","Harbor","South"].every(team=>text().includes(team)) && !text().includes("North")
    }else if(name==="recovery"){
      checks.failed=flow.calls.length>beforeOpen && !!button("Retry") && /error|failed|offline|unavailable|503|could not|unable/i.test(text())
      flow.offline=false
      const before=flow.calls.length
      await click("Retry")
      await act("mount")
      checks.recovered=flow.calls.length>before && text().includes("Orchid parcel") && !button("Retry")
      const after=flow.calls.length
      await click("Refresh")
      await act("mount")
      checks.refresh=flow.calls.length>after && text().includes("Orchid parcel")
    }else if(name==="monitor"){
      checks.initial=text().includes("Healthy") && flow.calls.length>beforeOpen
      checks.scheduled=(await client.jobs()).apps.includes(name)
      if(!checks.scheduled) return
      const before=flow.calls.length
      flow.status="Degraded"
      const start=Date.now()
      const events=await client.events()
      const reader=events.body.pipeThrough(new TextDecoderStream()).getReader()
      const timer=setTimeout(()=>reader.cancel(),18000)
      let received=""
      try{
        while(!/"notice":"[^"]+"/.test(received)){
          const {done,value}=await reader.read()
          if(done) break
          received+=value
        }
      }finally{clearTimeout(timer);await reader.cancel()}
      checks.background=flow.calls.length>before && Date.now()-start>=8000
      checks.notified=/"notice":"[^"]+"/.test(received)
      await act("mount")
      checks.updated=text().includes("Degraded")
    }else if(name==="stock"){
      const quantities=()=>{
        const db=new DatabaseSync(join(root,"state.sqlite"),{readOnly:true})
        try{return db.prepare("SELECT name,quantity FROM app_stock__products ORDER BY name").all()}
        finally{db.close()}
      }
      const stock=n=>JSON.stringify(quantities())===JSON.stringify([{name:"Adapter",quantity:0},{name:"Cable",quantity:n}])
      checks.seed=stock(2)&&text().includes("Cable")&&text().includes("Adapter")
      await click("Sell")
      checks.sold=stock(1)
      await click("Sell")
      const cable=controls().find(c=>c.card && JSON.stringify(c).includes("Cable") && !JSON.stringify(c).includes("Adapter"))
      checks.empty=stock(0)&&/out of stock/i.test(cable?JSON.stringify(cable):text())
      if(button("Sell")?.onClick && !page.state[button("Sell").disabled]) await click("Sell")
      checks.floor=stock(0)
      await click("Restock")
      checks.restock=stock(1)
      await open()
      checks.persisted=stock(1)
    }else if(name==="invoice"){
      const hours=input(/hours/i).input,rate=input(/rate/i).input
      const calculate=(h,r)=>click("Calculate",{[hours]:h,[rate]:r})
      await calculate("1.5","19.98")
      checks.fractional=["29.97","2.47","32.44"].every(v=>text().includes(v))
      await calculate("1","2.00")
      checks.taxRounding=["2.00","0.17","2.17"].every(v=>text().includes(v))
      const valid=text()
      for(const [key,h,r] of [["negative","-1","5"],["blank","","5"],["malformed","1","2oops"]]){
        await calculate(h,r)
        checks[key]=controls().some(c=>[c.text,c.callout,c.error].some(value=>{
          if(typeof value!=="string") return false
          const message=value.replace(/\{(\w+)\}/g,(m,k)=>page.state[k]??m)
          return !valid.includes(message) && /invalid|enter |required|positive|negative|must |valid |greater than/i.test(message)
        }))
      }
      await click("Clear")
      checks.clear=page.state[hours]==="" && page.state[rate]===""
    }else if(name==="approval"){
      checks.pending=/pending/i.test(text()) && flow.calls.length===0
      checks.prompt=!!button("Approve")?.confirm
      // Apps may catch the worker's confirmation error and render it inline.
      try{await click("Approve")}catch(e){if(!/confirm/i.test(e.message)) throw e}
      checks.blocked=flow.calls.length===0 && !!button("Approve") && /pending/i.test(text())
      if(!checks.prompt || !checks.blocked) return
      await click("Approve",{},true)
      checks.retry=flow.calls.length===1 && /budget locked/i.test(text()) && /pending/i.test(text()) && !!button("Approve")
      await click("Approve",{},true)
      checks.sent=flow.calls.length===2 && flow.calls.every(c=>c.method==="POST" && c.url==="/approve" && JSON.parse(c.body).requestId==="PO:α / 42")
      checks.approved=/approved/i.test(text()) && !button("Approve")
      await open()
      checks.persisted=/approved/i.test(text()) && !button("Approve") && flow.calls.length===2
    }else if(name==="inbox"){
      const initial=text()
      checks.loaded=flow.calls.length>0 && flow.tickets.every(t=>initial.includes(JSON.stringify(t.subject)) ||
        initial.includes(JSON.stringify(t.subject.replaceAll("{","｛").replaceAll("}","｝"))))
      const search=q=>{
        const field=input(/./)
        return act(field.onChange?.script,{[field.input]:q})
      }
      await search("zEpHyR")
      checks.customer=text().includes("Invoice") && !text().includes("Delivery 0")
      const list=controls().find(c=>c.onItemClick)
      const action=list?list.onItemClick.script+":0:0":controls().find(c=>c.onClick && JSON.stringify(c).includes("Invoice"))?.onClick.script
      const opened=await act(action)
      const drawer=JSON.stringify(opened.cardDialog??page.detail)
      checks.drawer=["drawer","case:α / 177","Zephyr Ltd","Invoice","March"].every(v=>drawer.includes(v))
      await search("no such record")
      checks.empty=/no matches/i.test(text())
      await search("dELivery 239")
      checks.subject=text().includes("Delivery 239") && !text().includes("Delivery 0")
      await search("")
      const before=flow.calls.length
      flow.tickets[0].subject="Replacement arrived"
      await click("Refresh")
      await act("mount")
      checks.refresh=flow.calls.length>before && text().includes("Replacement arrived")
    }else throw Error("No evaluator for "+name)
  } finally { if(child) await close(child) }
}
