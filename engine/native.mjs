import {execFile,spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {isAbsolute,join} from 'node:path'
import {createInterface} from 'node:readline'
import {adria} from '../api/client.ts'

const timeout=15000

// One authenticated loopback MCP endpoint per execution. The worker sees
// the advertised names; only the host can resolve a name to a live tool.
async function withTools(app,access,run){
  const catalog=await access.catalog()
  if(!catalog.length) return run({})
  const namespaces=new Map()
  const grants={read:[],write:[]}
  for(const {name,mode} of catalog){
    const [ns,tool]=name.split('.')
    if(!/^[A-Za-z_][\w-]*\.[A-Za-z_][\w-]*$/.test(name)) throw Error('Invalid tool name')
    if(!namespaces.has(ns)) namespaces.set(ns,new Map())
    namespaces.get(ns).set(tool,mode)
    grants[mode].push(name)
  }
  const authorization='Bearer '+randomUUID()
  const server=createServer(async(req,res)=>{
    const ns=req.url.slice(1)
    const tools=namespaces.get(ns)
    if(!tools || req.method!=='POST' || req.headers.authorization!==authorization)
      return res.writeHead(403).end()
    try{
      let body=''
      for await(const chunk of req.setEncoding('utf8')){
        body+=chunk
        if(body.length>524288) return res.writeHead(413).end()
      }
      const {id,method,params}=JSON.parse(body)
      if(id==null) return res.writeHead(202).end()
      let result
      if(method==='initialize'){
        result={protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'Adria host',version:'1'}}
      }else if(method==='tools/list'){
        result={tools:Array.from(tools,([name,mode])=>({
          name,inputSchema:{type:'object'},annotations:{readOnlyHint:mode==='read'}
        }))}
      }else if(method==='tools/call' && tools.has(params.name)){
        const value=await access.call(ns+'.'+params.name,params.arguments,tools.get(params.name))
        result={content:[{type:'text',text:JSON.stringify(value)}]}
      }else return res.writeHead(403).end()
      res.setHeader('Content-Type','application/json')
      res.end(JSON.stringify({jsonrpc:'2.0',id,result}))
    }catch{
      // Never forward host errors, credentials or grant details into the VM.
      res.writeHead(403).end()
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  try{
    const servers=Object.fromEntries([...namespaces.keys()].map(ns=>[ns,{
      type:'remote',url:`http://127.0.0.1:${server.address().port}/${ns}`,headers:{Authorization:authorization}
    }]))
    return await run({mcp:{servers},apps:{[app]:grants}})
  }finally{
    server.close()
    server.closeAllConnections()
  }
}

function batch(binary,args,options,input=''){
  return new Promise((resolve,reject)=>{
    const child=execFile(binary,args,{...options,maxBuffer:16*1024*1024},(error,stdout)=>{
      if(error) reject(error)
      else resolve(stdout)
    })
    // Wait for execFile to reap the child before removing its private home.
    child.stdin.on('error',()=>child.kill('SIGKILL'))
    child.stdin.end(input)
  })
}

async function connected(binary,args,options,request){
  const child=spawn(binary,args,{...options,stdio:['ignore','pipe','ignore']})
  const closed=new Promise(resolve=>child.once('close',resolve))
  const lines=createInterface({input:child.stdout})
  let timer,finished=false
  async function submit(){
    const {value}=await lines[Symbol.asyncIterator]().next()
    const link=new URL(value)
    if(link.origin!==`http://127.0.0.1:${link.port}` || !link.hash || finished) throw Error()
    const {token}=await adria(link.origin,link.hash.slice(1)).redeem({})
    if(finished || !token) throw Error()
    return request(adria(link.origin,token))
  }
  try{
    return await Promise.race([
      new Promise((_,reject)=>{
        child.once('error',reject)
        timer=setTimeout(reject,timeout)
      }),
      submit()
    ])
  }finally{
    finished=true
    clearTimeout(timer)
    lines.close()
    child.kill('SIGKILL')
    await closed
  }
}

// The host authorizes each operation and supplies a trusted, tenant-bound root.
export function nativeWorkspace({binary,root}){
  if(!isAbsolute(binary)||!isAbsolute(root)) throw TypeError('Absolute binary and workspace paths required')

  async function run(operation,fn,tools={}){
    try{
      const home=await mkdtemp(join(tmpdir(),'adria-engine-'))
      try{
        const config=join(home,'tools.json')
        await writeFile(config,JSON.stringify(tools),{mode:0o600})
        const options={cwd:home,env:{HOME:home,USERPROFILE:home,PATH:''},timeout,killSignal:'SIGKILL'}
        return await fn(['--tools',config],options)
      }finally{
        await rm(home,{recursive:true,force:true})
      }
    }catch{
      // Child errors can contain stderr, source, paths or pairing credentials.
      throw Error(`Native workspace ${operation} failed`)
    }
  }

  const serve=(operation,request,tools)=>run(operation,(flags,options)=>
    connected(binary,[...flags,'serve','--workspace',root,'--port','0'],options,request),tools)

  // Only combine identical source reads queued before the native call starts.
  // Never retain a result across turns or share mutable objects with callers.
  const loads=new Map()
  async function call(name,args={}){
    let input
    try{
      const messages=[
        {id:1,method:'initialize',params:{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'adria-engine',version:'1'}}},
        {method:'notifications/initialized'},
        {id:2,method:'tools/call',params:{name,arguments:args}}
      ]
      input=messages.map(message=>JSON.stringify({jsonrpc:'2.0',...message})+'\n').join('')
    }catch{
      throw Error('Native workspace MCP call failed')
    }
    const execute=()=>run('MCP call',async(flags,options)=>{
      if(name==='get_app') flags.push('--read-only')
      const output=await batch(binary,['--mcp','--workspace',root,...flags],options,input)
      const [hello,reply]=output.trim().split('\n').map(line=>JSON.parse(line))
      if(hello.id!==1||!hello.result||reply.id!==2||reply.result.isError||!reply.result.structuredContent) throw Error()
      return reply.result.structuredContent
    })
    if(name!=='get_app') return execute()
    if(!loads.has(input)){
      loads.set(input,Promise.resolve().then(()=>{
        loads.delete(input)
        return execute()
      }))
    }
    return loads.get(input).then(value=>structuredClone(value))
  }

  return {
    initialize:()=>run('initialization',async(flags,options)=>{
      await batch(binary,[...flags,'--init-workspace',root],options)
    }),
    call,
    workspace:()=>serve('snapshot',client=>client.workspace()),
    runAction:(body,access)=>withTools(body.id,access,tools=>serve('action',client=>client.action(body),tools)),
    action:body=>serve('action',client=>{
      if(!body||typeof body!=='object'||Array.isArray(body)) throw TypeError()
      // Submit exactly once, using the caller's revision even on conflict.
      return client.action(body)
    })
  }
}
