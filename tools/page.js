let active=false,notification
const tools=Object.create(null)
for(const item of catalog){
  const [server,name]=item.names
  tools[server]??=Object.create(null)
  tools[server][name]=(args={})=>{
    if(!active) throw Error("Use tools inside query() or an action")
    return invokeTool(server+"."+name,args)
  }
}
let searched=false
function search(options={}){
  if(loadKey && !discover) throw {discover:true}
  searched=true
  if(typeof options==="string") options={query:options}
  const {namespace,query="",offset=0,limit=100}=options
  const matches=catalog.filter(t=>(!namespace || t.names[0]===namespace) &&
    (t.path+" "+t.description).toLowerCase().includes(query.toLowerCase()))
  const items=matches.slice(offset,offset+limit)
  const remaining=Math.max(0,matches.length-offset-items.length)
  return {items,remaining,next:remaining?{offset:offset+items.length}:null}
}
const loaders=new Map(), refresh=new Set(), schedules=new Map(), notifications=new Set()
const cached=new Map(JSON.parse(cacheJSON))
const lifetimes=new Map()
function query(key,load,{every=0,cron="",background=!!cron,notify=false,cacheFor=0}={}){
  if(typeof key!=="string" || !key || key.length>256 || typeof load!=="function")
    throw Error("Use query(name, async loader)")
  loaders.set(key,load)
  if(!Number.isInteger(cacheFor) || cacheFor<0 || cacheFor>86400)
    throw Error("Use cacheFor in whole seconds from 0 to 86400")
  if(cacheFor) lifetimes.set(key,cacheFor)
  else lifetimes.delete(key)
  if(every!==0 && (!Number.isInteger(every) || every<10 || every>86400))
    throw Error("Use a query interval of 10–86400 seconds")
  if(typeof cron!=="string" || cron.length>128 || (cron && every))
    throw Error("Use either every or a five-field UTC cron expression")
  if(typeof background!=="boolean" || typeof notify!=="boolean" || (background && !every && !cron))
    throw Error("Background queries need every or cron and boolean notification settings")
  if(every || cron) schedules.set(key,{every,cron,background})
  else schedules.delete(key)
  if(notify===true) notifications.add(key)
  else notifications.delete(key)
  const item=cached.get(key)
  return {loading:!item || !!item.refreshing || refresh.has(key),data:item?.data,error:item?.error,
    stale:!!item?.stale,receivedAt:item?.data===undefined?undefined:item.received,
    refresh:()=>refresh.add(key)}
}
try {
  const patches=await renderPage((ADRIA_PAGE
  ),{state,initialState,event,widget,update,batch,literal,
    files:ADRIA_FILES,answers:JSON.parse(inputJSON).answers,tools,query,search,
    loaderNotice:message=>{
      if(!active || !loadKey) throw Error("Use notify inside an action or query loader")
      notification=message
    },
    beforeRender:()=>{active=false;loaders.clear();schedules.clear();notifications.clear();lifetimes.clear()},beforeAction:()=>{active=true}})
  if(loadKey){
    const load=loaders.get(loadKey)
    if(!load) throw Error("Query disappeared")
    active=true
    const data=await load()
    return JSON.stringify({data,notification})
  }
  return JSON.stringify({patches,keys:[...loaders.keys()],refresh:[...refresh],lifetimes:[...lifetimes],schedules:[...schedules],notifications:[...notifications],searched})
} catch(e){
  if(e?.discover) return JSON.stringify({discover:true})
  if(e?.request) return JSON.stringify({request:e.request})
  throw e
}
