function link(program){
  let code=program.trim().slice(15).replace(/;$/,"")
  const files=[]
  const sections=code.split("\n// @adria-main\n")
  if(sections.length===2){
    const blocks=sections[0].split("\n// @adria-page ")
    code=blocks.shift()
    for(const block of blocks){
      const i=block.indexOf("\n"),name=block.slice(0,i),body=block.slice(i+1)
      if(name.endsWith(" auto")) files.push("["+JSON.stringify(name.slice(0,-5))+","+body+"\n]")
      else code+="\n"+body
    }
    code+="\n"+sections[1]
  }
  return template.replace("ADRIA_FILES",()=>"["+files.join(",")+"]").replace("ADRIA_PAGE",()=>code)
}
const byteSize=text=>new TextEncoder().encode(text).length
async function runPage(source,bindings,dispatch,replayTime){
  let frame={source,bindings:JSON.stringify(bindings),rerender:!!dispatch && !bindings.loadKey}
  for(let slot=0;slot<=24;slot++){
    if(replayTime) frame.replayTime=replayTime
    const reply=await io("page",frame)
    if(reply.startsWith("!")) throw Error(reply.slice(1))
    if(!reply.startsWith("@")) return JSON.parse(reply)
    check(dispatch && slot<24,"Unexpected or excessive tool calls")
    // A batch includes earlier unsettled promises. Resume each call once.
    const call=JSON.parse(reply.slice(1))[0]
    const key=JSON.stringify(call.args)
    if(dispatch.calls[slot]){
      const previous=dispatch.calls[slot]
      check(previous.key===key,"Tool call order changed during replay")
      frame={...previous.answer,id:call.call_id}
      continue
    }
    try{
      const [path,args]=call.args
      const entry=grants(dispatch.id).find(item=>item.names.join(".")===path)
      check(entry,"Tool not granted")
      check(entry.kind!=="write" || dispatch.write,"Writes require a confirmed click, submit or card move")
      await resolveTool(entry)
      check(args && typeof args==="object" && !Array.isArray(args) &&
        new schema.Validator(entry.input,"2020-12").validate(args).valid,"Invalid arguments for "+path)
      const value=JSON.stringify(await callTool(entry,args))
      check(byteSize(value)<=262144,"Tool result exceeds 256 KiB")
      frame={id:call.call_id,failed:false,value}
    }catch(e){
      frame={id:call.call_id,failed:true,value:JSON.stringify(e.message)}
    }
    dispatch.calls.push({key,answer:frame})
  }
  throw Error("Too many tool calls")
}

const pages=new Map()
// The page VM never receives the scope or credential material. Local
// commands may choose an account independently, so keep them memory-only.
async function cacheScope(page,id,allowed){
  if(!page.workspace || embedded || await io("env","ADRIA_QUERY_CACHE")!=="1") return ""
  const identity=[file,config,page.workspace,id,page.program]
  for(const {names:[ns,name]} of allowed){
    const entry=api[ns]?.[name]??servers[ns]
    if(!entry || entry.type==="local") return ""
    if(!api[ns]?.[name] && oauth(entry)){
      const session=await credentials(ns,"get")
      if(!session?.access_token) return ""
      identity.push(session.access_token)
    }else identity.push(await expand(entry.headers))
  }
  return await io("challenge",JSON.stringify(identity))
}
function remember(page,key,item){
  if(!page.cache.has(key) && page.cache.size>=16) page.cache.delete([...page.cache.keys()][0])
  page.cache.set(key,item)
}
async function restore(page,id,allowed,out,now){
  if(page.scope===undefined){
    try{page.scope=await cacheScope(page,id,allowed)}catch{page.scope=""}
  }
  if(!page.scope) return false
  let restored=false
  for(const [key,ttl] of out.lifetimes){
    if(page.cache.has(key) || page.pending.has(key) || out.refresh.includes(key)) continue
    const data=await io("query_cache",{scope:page.scope,key,ttl})
    if(!data) continue
    try{
      const entry=JSON.parse(data)
      if(!Number.isInteger(entry.received) || entry.received>now || !own(entry,"data")) continue
      remember(page,key,{data:entry.data,received:entry.received,ttl})
      restored=true
    }catch{} // An unreadable entry is a miss, never a failed mount.
  }
  return restored
}
let ticket=0
const jobs=new Map()
async function cancelRead(page,key){
  const ticket=page.pending.get(key)
  if(ticket===undefined) return
  page.pending.delete(key)
  await io("cancel",String(ticket))
}
async function runLoader(line){
  const {id,source,inputJSON,cacheJSON,loadKey,ticket}=JSON.parse(line)
  try{
    const dispatch={id,calls:[],write:false}
    const bindings={inputJSON,cacheJSON,loadKey,catalog:grants(id),discover:false}
    let item=JSON.parse(await runPage(source,bindings,dispatch))
    if(item.discover){
      bindings.catalog=await catalog(id)
      bindings.discover=true
      item=JSON.parse(await runPage(source,bindings,dispatch))
    }
    check(own(item,"data") && byteSize(JSON.stringify(item.data))<=262144,"Return up to 256 KiB from query(); use db outside the loader")
    return JSON.stringify({ticket,item})
  }catch(e){return JSON.stringify({ticket,item:{error:e.message}})}
}
async function collect(wait){
  while(jobs.size){
    const result=await io("collect",wait?"wait":"")
    if(!result) break
    const {ticket,item}=JSON.parse(result)
    const {page,key,previous,ttl,old}=jobs.get(ticket)
    jobs.delete(ticket)
    if(page.pending.get(key)!==ticket || pages.get(page.id)!==page) continue
    page.pending.delete(key)
    if(own(item,"data") && item.notification!==undefined) {
      page.notice={key,message:item.notification}
      delete item.notification
    }
    if(previous!==undefined && own(item,"data") && JSON.stringify(item.data)!==previous) page.changed.add(key)
    if(previous!==undefined && !own(item,"data")) item.previous=previous
    const now=Number(await io("now"))
    const transient=/^(?:Error: )?(?:HTTP request failed|(?:MCP )?HTTP (?:429|5\d\d)\b)/.test(item.error??"")
    if(ttl && transient && old && own(old,"data") && now>=old.received && now<old.received+ttl){
      remember(page,key,{...item,data:old.data,received:old.received,attempted:now,stale:true,ttl})
    }else{
      remember(page,key,{...item,received:now,ttl})
    }
    if(ttl && page.scope){
      if(own(item,"data")) await io("query_cache",{scope:page.scope,key,ttl,value:JSON.stringify(item.data)})
      else if(!transient) await io("query_cache",{scope:page.scope,key,ttl:0})
    }
  }
}
async function render(line){
  const r=JSON.parse(line),id=r.id
  check(!r.background || (r.action==="mount" && !r.confirmed && !r.catalog && !r.wait),"Background jobs are read-only")
  const allowed=grants(id)
  check(allowed.length,"This application has no tool grants")
  if(r.catalog) return "#"+JSON.stringify(await catalog(id))
  const program=r.widgets.find(w=>w.id===id).program
  check(program.trim().startsWith("export default function") && !r.resultField,"Expected a connected page")
  const prior=pages.get(id)
  if(prior?.program!==program || prior?.workspace!==r.cacheScope){
    // Cancel queued tickets before waking the running HTTP read.
    if(prior) for(const key of [...prior.pending.keys()].reverse()) await cancelRead(prior,key)
    pages.set(id,{id,workspace:r.cacheScope,program,source:link(program),cache:new Map(),pending:new Map(),changed:new Set()})
  }
  const p=pages.get(id)
  const action=r.action
  if(!r.answers?.length || !p.action){
    await collect(false)
    p.action={id,calls:[],write:!!r.confirmed && /^(onClick|onSubmit|onCardMove|onMove):/.test(action)}
  }
  const inputJSON=JSON.stringify({id,event:action,answers:r.answers??[],
    widgets:r.widgets.map(w=>({id:w.id,state:w.state??{},initialState:w.initialState}))})
  async function evaluate(discover){
    const list=discover?await catalog(id):allowed
    return JSON.parse(await runPage(p.source,{inputJSON,cacheJSON:JSON.stringify([...p.cache]),loadKey:"",catalog:list},
      action==="mount"?null:p.action,r.answers?.[0]?.query?.now))
  }
  const now=Number(await io("now"))
  if(action==="mount") for(const [key,item] of p.cache){
    if(item.ttl && !p.pending.has(key) && (item.received>now || item.received+item.ttl<=now)) p.cache.delete(key)
  }
  let out=await evaluate(false)
  const discover=out.searched && !r.defer && !r.background
  if(discover) out=await evaluate(true)
  if(out.request) return "@"+JSON.stringify(out.request)
  check(out.keys.length<=8,"Use at most eight queries per page")
  if(action==="mount" && out.lifetimes.length && await restore(p,id,allowed,out,now)){
    out=await evaluate(discover)
    if(out.request) return "@"+JSON.stringify(out.request)
  }
  const ttlByKey=new Map(out.lifetimes)
  // A conditional query can disappear while its host request is in flight.
  // Release its ticket so a late completion cannot populate the new view.
  if(!r.background) for(const key of [...p.pending.keys()].reverse()){
    if(!out.keys.includes(key)){
      await cancelRead(p,key)
      if(p.cache.get(key)?.refreshing) p.cache.delete(key)
    }
  }
  if(!r.background) for(const key of [...out.refresh].reverse()){
    const old=p.cache.get(key)
    if(ttlByKey.has(key) && old && own(old,"data")) old.refreshing=true
    else p.cache.delete(key)
    await cancelRead(p,key)
  }
  check(out.keys.length<=8,"Use at most eight queries per page")
  let loading=r.defer && out.searched
  let delay=0
  const expired=new Map()
  const background=new Set()
  for(const [key,{every,cron,background:enabled}] of out.schedules){
    if(enabled) background.add(key)
    if(r.background && !enabled) continue
    const item=p.cache.get(key)
    let remaining
    if(cron){
      check(typeof cron==="string" && cron.length<=128 && cron.trim().split(/\s+/).length===5,"Expected five UTC cron fields")
      const next=Number(await io("cron",{expression:cron,after:item?.attempted??item?.received??now}))
      // Recheck wall time after suspend or a clock change.
      remaining=Math.min(60,next-now)
    }else{
      check(Number.isInteger(every) && every>=10 && every<=86400,"Invalid query interval")
      remaining=item?Math.min(every,(item.attempted??item.received)+every-now):every
    }
    if(!item) continue
    if(remaining<=0 && !r.defer && action==="mount" && jobs.size<8) {
      expired.set(key,item)
      if(ttlByKey.has(key)) item.refreshing=true
      else p.cache.delete(key)
    }
    else delay=delay?Math.min(Math.max(1,remaining),delay):Math.max(1,remaining)
  }
  for(const key of out.keys){
    if(r.background && !background.has(key)) continue
    if(p.cache.has(key) && !p.cache.get(key).refreshing) continue
    loading=true
    if(r.wait && jobs.size>=8 && !p.pending.has(key)) await collect(true)
    if(r.defer || action!=="mount" || p.pending.has(key) || jobs.size>=8) continue
    ticket++
    await io("enqueue",{ticket,id,source:p.source,inputJSON,loadKey:key,cacheJSON:JSON.stringify([...p.cache])})
    p.pending.set(key,ticket)
    const old=expired.get(key)??p.cache.get(key)
    const previous=out.notifications.includes(key) && expired.has(key)?old?.previous??JSON.stringify(old?.data):undefined
    jobs.set(ticket,{page:p,key,previous,ttl:ttlByKey.get(key),old})
  }
  if(loading && r.wait){
    await collect(true)
    out=await evaluate(discover)
    if(out.request) return "@"+JSON.stringify(out.request)
    loading=false
    // A headless service waits for the initial result and still needs the
    // next wakeup. One-shot compiler requests do not own a scheduler.
    if(r.live && out.schedules.length) delay=1
  }
  const message=p.notice && !r.wait && !r.defer && out.keys.includes(p.notice.key)?p.notice.message:undefined
  p.notice=undefined
  const reply=await runPage("",{inputJSON:message===undefined?line:JSON.stringify({...r,loaderNotice:message}),outputJSON:JSON.stringify(out.patches)},null)
  const notify=!r.wait && out.notifications.some(key=>p.changed.has(key))
  p.changed.clear()
  const scheduled=!r.wait || r.live
  return (background.size && scheduled?"*":"")+(notify?"+":"")+(loading?"~":delay && scheduled?"^"+delay+":":"")+reply
}

if(mode==="--manage"){
  try{return JSON.stringify(await manage())}
  catch(e){return JSON.stringify({ok:false,message:e.message,rows:[],active:[],tools:[],grants:[],config:""})}
}
if(mode==="--catalog"){
  const output=[]
  for(const app of appIds()) if(grants(app).length) output.push(app+" "+JSON.stringify(await catalog(app)))
  return output.join("\n")
}
let response=""
while(true){
  const line=await io("next",response)
  try{
    response=mode==="--load"?await runLoader(line):await render(line)
    check(byteSize(response)<=524288,"Update exceeds 512 KiB")
  }catch(e){response="!"+String(e.message).slice(0,300).replace(/[\r\n]/g," ")}
}
