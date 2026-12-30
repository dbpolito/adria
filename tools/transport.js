// Blood validates the URL again before opening the socket. No redirects:
// credentials are scoped to a single configured resource.
function endpoint(url){
  const match=/^(https?):\/\/([^/?#@\s\\]+)([/?][^#\s\\]*)?$/.exec(url)
  check(match && (match[1]==="https" || /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(match[2])),"Use HTTPS or loopback HTTP")
  return {host:match[2],origin:match[1]+"://"+match[2],path:(match[3]??"").split("?")[0]}
}
function form(params){
  return Object.entries(params).map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(String(v))).join("&")
}
async function expand(fields){
  const out=Object.create(null)
  for(const [key,raw] of Object.entries(fields??{})){
    let value=""
    for(const part of raw.split(/(\{env:[A-Za-z_]\w*\})/)){
      if(!part.startsWith("{env:")) value+=part
      else{
        const replacement=await io("env",part.slice(5,-1))
        check(replacement,"Missing environment variable "+part.slice(5,-1))
        value+=replacement
      }
    }
    out[key]=value
  }
  return out
}
async function http(url,method="GET",headers={},body="",id=0){
  endpoint(url)
  return JSON.parse(await io("http",{url,method,headers,body,id}))
}
// Keep throttling in the host. Never replay a write after an ambiguous reply.
const cooldowns=new Map()
async function limited(resource,send){
  const until=cooldowns.get(resource)
  if(until){
    const remaining=until-Number(await io("now"))
    check(remaining<=0,"HTTP 429: retry in "+remaining+"s")
    cooldowns.delete(resource)
  }
  const response=await send()
  if(response.status===429){
    const seconds=/^\d+$/.test(response.retryAfter)?Math.max(1,Math.min(86400,Number(response.retryAfter))):60
    cooldowns.set(resource,Number(await io("now"))+seconds)
    throw Error("HTTP 429: retry in "+seconds+"s")
  }
  return response
}
async function rest(e,args){
  const method=e.method||"GET",headers=await expand(e.headers)
  let url=e.url,body=""
  if(method==="GET"){
    const query=form(args)
    if(query) url+=(url.includes("?")?"&":"?")+query
  }else{
    headers["Content-Type"]="application/json"
    body=JSON.stringify(args)
  }
  const response=await limited(e.url,()=>http(url,method,headers,body))
  check(response.status!==401,"HTTP 401: check the connection credentials and refresh.")
  check(response.status!==403,"HTTP 403: check the account’s access to this resource.")
  check(response.status>=200 && response.status<300,"HTTP "+response.status)
  return response.body?JSON.parse(response.body):null
}

const connections=new Map()
class SessionExpired extends Error {}
async function connect(name,login=false){
  if(connections.has(name)) return connections.get(name)
  const s=servers[name]
  check(s && !s.disabled,"Unknown or disabled server "+name)
  let seq=0,index,token,version=""
  const local=s.type==="local"
  const headers={"Accept":"application/json, text/event-stream","Content-Type":"application/json"}
  if(local){
    check(s.command?.length,"Missing server command")
    index=Number(await io("start",{command:s.command,cwd:s.cwd??"",environment:await expand(s.environment)}))
  }else{
    check(s.type==="remote","Unknown server type")
    Object.assign(headers,await expand(s.headers))
    if(oauth(s) && !login) token=await credentials(name,"get")
  }
  async function rpc(method,params,notify=false){
    const id=notify?0:++seq
    const message={jsonrpc:"2.0",method,params}
    if(id) message.id=id
    const text=JSON.stringify(message)
    let body
    if(local) body=await io("rpc",{index,id,text})
    else{
      if(version) headers["MCP-Protocol-Version"]=version
      if(token) headers.Authorization="Bearer "+(await accessToken(name,token))
      const send=()=>limited(s.url,()=>http(s.url,"POST",headers,text,id))
      let response=await send()
      if(response.status===404 && headers["Mcp-Session-Id"]){
        connections.delete(name)
        catalogs.clear()
        throw new SessionExpired("MCP session expired. Check the result before trying again.")
      }
      if([401,403].includes(response.status) && oauth(s)){
        connections.delete(name)
        catalogs.clear()
        check(login && !token && method==="initialize","Sign in required. Open MCP servers and sign in again.")
        token=await authorize(name,response.challenge)
        headers.Authorization="Bearer "+token.access_token
        response=await send()
      }
      check(response.status>=200 && response.status<300,"MCP HTTP "+response.status)
      if(response.session) headers["Mcp-Session-Id"]=response.session
      body=response.body
    }
    if(notify) return
    const reply=JSON.parse(body)
    check(reply.jsonrpc==="2.0" && reply.id===id && !reply.error && reply.result,"MCP "+method+" failed")
    return reply.result
  }
  const init=await rpc("initialize",{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"Adria",version:"1"}})
  version=init.protocolVersion
  check(["2025-11-25","2025-06-18","2025-03-26","2024-11-05"].includes(version),"Unsupported MCP version")
  await rpc("notifications/initialized",{},true)
  const tools=Object.create(null)
  let cursor="",pages=0
  do{
    check(++pages<=32,"Too many tool pages")
    const result=await rpc("tools/list",cursor?{cursor}:{})
    for(const item of result.tools) if(valid(item.name)) tools[item.name]=item
    cursor=result.nextCursor
  }while(cursor)
  const session={tools,rpc}
  connections.set(name,session)
  return session
}

async function resolveTool(item){
    const [ns,name]=item.names
    const e=api[ns]?.[name]
    const info=e??(await connect(ns)).tools[name]
    check(info,"Unknown tool "+item.path)
    if(item.kind==="read"){
      check(e?(!e.method || e.method==="GET"):(!info.annotations || info.annotations.readOnlyHint),item.path+" needs a write grant")
    }
    item.description=info.description??""
    item.input=info.inputSchema??{type:"object"}
    item.signature=item.path+"("+JSON.stringify(item.input)+")"
    return item
}
const catalogs=new Map()
async function catalog(id){
  if(catalogs.has(id)) return catalogs.get(id)
  const list=grants(id)
  for(const item of list) await resolveTool(item)
  catalogs.set(id,list)
  return list
}
async function callTool(item,args){
  const [ns,name]=item.names
  const e=api[ns]?.[name]
  if(e) return await rest(e,args)
  const retryable=item.kind==="read" && connections.get(ns).tools[name].annotations?.readOnlyHint===true
  const invoke=()=>connections.get(ns).rpc("tools/call",{name,arguments:args})
  let result
  try{result=await invoke()}catch(error){
    if(!(error instanceof SessionExpired) || !retryable) throw error
    // A fresh session can expose a different tool definition.
    await resolveTool(item)
    check(connections.get(ns).tools[name].annotations?.readOnlyHint===true,
      "MCP session changed. Refresh to verify tool access.")
    check(new schema.Validator(item.input,"2020-12").validate(args).valid,"Invalid arguments for "+item.path)
    result=await invoke()
  }
  check(!result.isError,"MCP call failed")
  if(result.structuredContent!=null) return result.structuredContent
  const text=result.content.filter(c=>c.type==="text").map(c=>c.text).join("\n")
  try{return JSON.parse(text)}catch{return text}
}
