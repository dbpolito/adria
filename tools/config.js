// The protocol runs in a separate, trusted VM. Configuration and credentials
// stay here; the page receives only its granted catalog and call results.
const io=(op,value="")=>invokeTool(op,typeof value==="string"?value:JSON.stringify(value))
const req=JSON.parse(operation)
const embedded=!config && (learn || req.learn)
const doc=config?JSON.parse(config):embedded?builtin:{}
const servers=(doc.mcp??={}).servers??={}
const apps=doc.apps??={}
const api=doc.api??={}
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key)
const valid=name=>typeof name==="string" && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(name) &&
  !["constructor","prototype","__proto__","then"].includes(name)
const validApp=id=>typeof id==="string" && /^[A-Za-z0-9_-]{1,40}$/.test(id) && id!=="__proto__"
const check=(ok,message)=>{if(!ok) throw Error(message)}
const oauth=s=>s.type==="remote" && !Object.keys(s.headers??{}).length && s.oauth!==false
// An older configuration with explicit permissions stays opt-in. A new
// connection publishes its discovered tools once, including to future apps.
function policy(name){
  const s=servers[name]
  if(s.access==="all" || s.access==="selected") return s.access
  if(s.access!=null) return "custom"
  return Object.values(apps).some(rule=>["read","write","off"].some(k=>
    rule[k]?.some(path=>path.startsWith(name+"."))))?"custom":"all"
}
function permitted(server,id){
  return !server.disabled && (server.access!=="selected" ||
    (Array.isArray(server.selected) && server.selected.includes(id)))
}
function appIds(){
  const ids=new Set(Object.keys(apps))
  for(const server of Object.values(servers)){
    if(server.disabled || !Object.keys(server.toolAccess??{}).length) continue
    if(server.access==="all") ids.add("*")
    if(server.access==="selected") for(const id of server.selected??[]) ids.add(id)
  }
  return [...ids].sort()
}
function grants(app){
  const entries=[],seen=new Set()
  const permissions=own(apps,app)?apps[app]:{}
  function add(key,kind){
    const names=key.split(".")
    check(names.length===2 && names.every(valid) && !seen.has(key),"Invalid or duplicate tool grant")
    seen.add(key)
    if(kind==="off" || (own(servers,names[0]) && !permitted(servers[names[0]],app))) return
    const path="tools"+names.map(n=>n.includes("-")?'["'+n+'"]':"."+n).join("")
    entries.push({names,path,kind,description:"",input:{},signature:path+"(args)"})
  }
  for(const kind of ["read","write","off"]) for(const key of permissions[kind]??[]) add(key,kind)
  for(const [name,s] of Object.entries(servers)){
    if(!permitted(s,app) || !["all","selected"].includes(s.access)) continue
    for(const [tool,kind] of Object.entries(s.toolAccess??{})){
      const key=name+"."+tool
      if(!seen.has(key)) add(key,kind==="read"?"read":"write")
    }
  }
  return entries
}

async function manage(){
  const {name,op,app,tool,access}=req
  if(op==="list_connections" || op==="describe_tool"){
    const list=grants(app)
    if(op==="list_connections"){
      const rows=Object.entries(servers).map(([name,s])=>({name,type:s.type,disabled:!!s.disabled,access:policy(name)}))
      for(const name of Object.keys(api)) rows.push({name,type:"rest"})
      return {ok:true,servers:rows,tools:list.map(item=>({path:item.names.join("."),kind:item.kind}))}
    }
    const entry=list.find(item=>item.names.join(".")===tool)
    check(entry,"Tool unavailable for this app")
    return {ok:true,tool:await resolveTool(entry)}
  }
  let message="",tools=[],saved=false
  if(!["init","list"].includes(op)){
    check(valid(name),"Use a server name starting with a letter or underscore, followed by letters, digits, underscores or hyphens.")
    const s=own(servers,name)?servers[name]:null
    check(s || op==="add","Server no longer exists")
    if(op==="connect" || op==="login"){
      check(!s.disabled,"Server disabled")
      const session=await connect(name,op==="login")
      tools=Object.keys(session.tools).filter(valid).sort()
      if(policy(name)!=="custom"){
        const defaults=Object.create(null)
        for(const key of tools) defaults[key]=session.tools[key].annotations?.readOnlyHint===true?"read":"write"
        saved=JSON.stringify(s.toolAccess)!==JSON.stringify(defaults)
        s.access=policy(name)
        s.toolAccess=defaults
      }
      message="Connected · "+tools.length+" tools"
    }else if(op==="logout"){
      await credentials(name,"delete")
      message="Signed out on this device"
    }else{
      if(op==="add"){
        check(!s && !own(api,name),"That server name is already in use")
        const address=req.address.trim()
        if(req.kind==="remote"){
          endpoint(address)
          check(!address.includes("?"),"Use a URL without query parameters")
          servers[name]={type:"remote",url:address}
          if(req.client) servers[name].oauth={client_id:req.client}
        }else{
          check(req.kind==="local","Choose local or remote")
          const command=address.startsWith("[")?JSON.parse(address):address.split(/\s+/)
          check(Array.isArray(command) && command[0] && command.every(a=>typeof a==="string"),"Enter a command")
          servers[name]={type:"local",command}
        }
        servers[name].access=access==="selected"?"selected":"all"
        message="Server added. Connect to discover tools."
      }else if(op==="scope"){
        check(["all","selected"].includes(access),"Choose app access")
        if(access==="selected"){
          check(Array.isArray(req.selected) && req.selected.every(validApp),"Invalid app selection")
          s.selected=[...new Set(req.selected)]
        }
        s.access=access
        message=s.toolAccess?"App access saved":"App access saved. Connect to discover tools."
      }else if(op==="enable" || op==="disable"){
        s.disabled=op==="disable"
        message="Server settings saved"
      }else if(op==="remove"){
        if(oauth(s)) await credentials(name,"delete")
        delete servers[name]
        for(const rule of Object.values(apps)) for(const k of ["read","write","off"])
          if(rule[k]) rule[k]=rule[k].filter(path=>!path.startsWith(name+"."))
        message="Server removed"
      }else{
        check(op==="grant" && validApp(app) && valid(tool) && ["read","write","off"].includes(access),"Choose an app, tool and permission")
        check(permitted(s,app),"This app is excluded from the server")
        s.access=policy(name)
        if(!own(apps,app)) apps[app]={}
        for(const k of ["read","write","off"]){
          const path=name+"."+tool
          apps[app][k]=(apps[app][k]??[]).filter(p=>p!==path)
          if(k===access && (s.toolAccess?.[tool]??(s.access==="custom"?"off":""))!==access) apps[app][k].push(path)
        }
        message="App permission saved"
      }
      saved=true
    }
  }
  const report={ok:true,rows:[],active:[],inactive:[],grants:[],message,tools,
    config:saved||config?file:embedded?"--learn":""}
  for(const id of appIds()){
    if(grants(id).length) report.active.push(id)
    else report.inactive.push(id)
    for(const k of ["read","write","off"]) for(const path of apps[id]?.[k]??[]) report.grants.push(id+":"+k+":"+path)
  }
  for(const key of Object.keys(servers).sort()){
    const server=servers[key],kind=server.type
    const target=kind==="remote"?endpoint(server.url).host:server.command[0].split(/[\\/]/).pop()
    const signed=op!=="init" && oauth(server) && !!(await credentials(key,"get"))
    const access=policy(key),selected=server.selected??[]
    const defaults=server.toolAccess??{}
    const read=Object.keys(defaults).filter(t=>defaults[t]==="read")
    const write=Object.keys(defaults).filter(t=>defaults[t]!=="read")
    report.rows.push({name:key,kind,target,disabled:!!server.disabled,oauth:oauth(server),signed,access,selected,read,write})
  }
  if(saved) await io("save",JSON.stringify(doc,null,2)+"\n")
  return report
}
