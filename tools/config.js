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
const check=(ok,message)=>{if(!ok) throw Error(message)}
const oauth=s=>s.type==="remote" && !Object.keys(s.headers??{}).length && s.oauth!==false
function grants(app){
  const entries=[],seen=new Set()
  const permissions=own(apps,app)?apps[app]:{}
  for(const kind of ["read","write"]) for(const key of permissions[kind]??[]){
    const names=key.split(".")
    check(names.length===2 && names.every(valid) && !seen.has(key),"Invalid or duplicate tool grant")
    seen.add(key)
    if(servers[names[0]]?.disabled) continue
    const path="tools"+names.map(n=>n.includes("-")?'["'+n+'"]':"."+n).join("")
    entries.push({names,path,kind,description:"",input:{},signature:path+"(args)"})
  }
  return entries
}

async function manage(){
  const {name,op,app,tool,access}=req
  let message="",tools=[],saved=false
  if(!["init","list"].includes(op)){
    check(valid(name),"Use a server name starting with a letter or underscore, followed by letters, digits, underscores or hyphens.")
    const s=own(servers,name)?servers[name]:null
    check(s || op==="add","Server no longer exists")
    if(op==="connect" || op==="login"){
      check(!s.disabled,"Server disabled")
      const session=await connect(name,op==="login")
      tools=Object.keys(session.tools).filter(valid).sort()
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
        message="Server added. Connect to review tools."
      }else if(op==="enable" || op==="disable"){
        s.disabled=op==="disable"
        message="Server settings saved"
      }else if(op==="remove"){
        if(oauth(s)) await credentials(name,"delete")
        delete servers[name]
        for(const rule of Object.values(apps)) for(const k of ["read","write"])
          if(rule[k]) rule[k]=rule[k].filter(path=>!path.startsWith(name+"."))
        message="Server removed"
      }else{
        check(op==="grant" && valid(app) && valid(tool) && ["read","write","off"].includes(access),"Choose an app, tool and permission")
        if(!own(apps,app)) apps[app]={}
        for(const k of ["read","write"]){
          const path=name+"."+tool
          apps[app][k]=(apps[app][k]??[]).filter(p=>p!==path)
          if(k===access) apps[app][k].push(path)
        }
        message="App permission saved"
      }
      saved=true
    }
  }
  const report={ok:true,rows:[],active:[],grants:[],message,tools,
    config:saved||config?file:embedded?"--learn":""}
  for(const id of Object.keys(apps).sort()){
    if(grants(id).length) report.active.push(id)
    for(const k of ["read","write"]) for(const path of apps[id][k]??[]) report.grants.push(id+":"+k+":"+path)
  }
  for(const key of Object.keys(servers).sort()){
    const server=servers[key],kind=server.type
    const target=kind==="remote"?endpoint(server.url).host:server.command[0].split(/[\\/]/).pop()
    const signed=op!=="init" && oauth(server) && !!(await credentials(key,"get"))
    report.rows.push({name:key,kind,target,disabled:!!server.disabled,oauth:oauth(server),signed})
  }
  if(saved) await io("save",JSON.stringify(doc,null,2)+"\n")
  return report
}
