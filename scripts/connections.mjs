// This module runs in the trusted desktop host. Only the resulting tool
// signatures and JSON values cross the Code Mode boundary.
import {readFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import Ajv from 'ajv'

const ajv=new Ajv({strict:false,ownProperties:true,addUsedSchema:false,validateFormats:false})
const safeName=name=>/^[a-zA-Z_][\w-]*$/.test(name) && !['constructor','__proto__','prototype','then'].includes(name)
const expand=value=>value.replace(/\{env:([A-Za-z_]\w*)\}/g,(_,key)=>{
  if(!process.env[key]) throw Error(`Missing environment variable ${key}`)
  return process.env[key]
})
const variables=values=>Object.fromEntries(Object.entries(values??{}).map(([key,value])=>[key,expand(value)]))
function urlFor(value){
  const url=new URL(value)
  if(url.username || url.password || !(url.protocol==='https:' ||
    url.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)))
    throw Error('Use HTTPS or a local HTTP server')
  return url
}

function content(result){
  if(result.isError) throw Error('MCP server declined the call')
  if(result.structuredContent!==undefined) return result.structuredContent
  const text=result.content.filter(c=>c.type==='text').map(c=>c.text).join('\n')
  try {return JSON.parse(text)} catch {return text}
}

async function http(endpoint,args,signal){
  const url=urlFor(endpoint.url)
  const method=endpoint.method??'GET'
  const headers=variables(endpoint.headers)
  let body
  if(method==='GET'){
    for(const [key,value] of Object.entries(args)) url.searchParams.set(key,String(value))
  } else {
    headers['content-type']='application/json'
    body=JSON.stringify(args)
  }
  const response=await fetch(url,{method,body,headers,signal,redirect:'error'})
  if(!response.ok) throw Error(`HTTP ${response.status}`)
  if(!response.body) return null
  const chunks=[]
  let size=0
  for await(const chunk of response.body){
    if((size+=chunk.length)>262144) throw Error('Response exceeds 256 KiB')
    chunks.push(chunk)
  }
  return size?JSON.parse(Buffer.concat(chunks).toString()):null
}

export function connections(file){
  const config=JSON.parse(readFileSync(file,'utf8'))
  const servers=config.mcp?.servers??{}
  const clients=new Map()
  const grants=new Map()
  for(const [app,policy] of Object.entries(config.apps??{})){
    const allowed=new Map()
    for(const kind of ['read','write']) for(const path of policy[kind]??[]){
      const parts=path.split('.')
      if(parts.length!==2 || !parts.every(safeName) || allowed.has(path)) throw Error(`Invalid or duplicate grant ${path}`)
      allowed.set(path,kind)
    }
    grants.set(app,allowed)
  }
  async function connect(name){
    const spec=Object.hasOwn(servers,name) && servers[name]
    if(!spec || spec.disabled) throw Error(`Missing or disabled MCP server: ${name}`)
    const client=new Client({name:'adria',version:'1.0'})
    let transport
    if(spec.type==='local'){
      const [command,...args]=spec.command
      transport=new StdioClientTransport({command,args,env:variables(spec.environment),
        cwd:resolve(dirname(file),spec.cwd??'.'),stderr:'ignore'})
    } else if(spec.type==='remote'){
      transport=new StreamableHTTPClientTransport(urlFor(spec.url),{
        requestInit:{headers:variables(spec.headers),redirect:'error'}
      })
    } else throw Error(`Invalid MCP transport for ${name}`)
    try {
      await client.connect(transport,{timeout:10000})
      const tools=new Map()
      let cursor
      let pages=0
      do {
        if(++pages>64) throw Error('Too many pages in tool catalog')
        const page=await client.listTools({cursor},{timeout:10000})
        for(const t of page.tools) tools.set(t.name,t)
        cursor=page.nextCursor
        if(tools.size>2048) throw Error('Tool catalog too large')
      } while(cursor)
      return {client,tools}
    } catch {
      await client.close().catch(()=>{})
      throw Error(`Cannot connect to MCP server ${name}`)
    }
  }
  async function describe(path,kind){
    const [namespace,name]=path.split('.')
    const group=Object.hasOwn(config.api??{},namespace) && config.api[namespace]
    if(group && Object.hasOwn(group,name)){
      const endpoint=group[name]
      if(kind==='read' && (endpoint.method??'GET')!=='GET') throw Error(`${path} needs a write grant`)
      return {...endpoint,call:(args,signal)=>http(endpoint,args,signal)}
    }
    if(!clients.has(namespace)) clients.set(namespace,connect(namespace).catch(error=>{
      clients.delete(namespace)
      throw error
    }))
    const {client,tools}=await clients.get(namespace)
    const tool=tools.get(name)
    if(!tool) throw Error(`Unknown MCP tool ${path}`)
    if(kind==='read' && tool.annotations?.readOnlyHint===false) throw Error(`${path} needs a write grant`)
    return {...tool,call:async(args,signal)=>content(await client.callTool(
      {name,arguments:args},undefined,{signal,timeout:20000}))}
  }
  const catalogs=new Map()
  async function catalog(app){
    if(!grants.has(app)) throw Error(`No tools granted to ${app}`)
    if(!catalogs.has(app)) catalogs.set(app,Promise.all([...grants.get(app)].map(async([path,kind])=>{
      const spec=await describe(path,kind)
      const input=spec.inputSchema??{type:'object'}
      const validate=ajv.compile(input)
      return {path,kind,input,description:spec.description??path,async call(args,signal){
        if(!validate(args)) throw Error(`Invalid arguments for ${path}: ${ajv.errorsText(validate.errors)}`)
        const value=await spec.call(args,signal)
        if(Buffer.byteLength(JSON.stringify(value))>262144) throw Error('Tool result exceeds 256 KiB')
        return value
      }}
    })).catch(error=>{catalogs.delete(app);throw error}))
    return catalogs.get(app)
  }
  // Render against the grant list immediately. Discovery can involve a
  // network handshake, so only loaders, actions and the inspector await it.
  const ready=new Map()
  function available(app){
    return ready.get(app)??[...grants.get(app)].map(([path,kind])=>({
      path,kind,description:path,input:{type:'object'},
      async call(args,signal){
        const list=await catalog(app)
        ready.set(app,list)
        return list.find(tool=>tool.path===path).call(args,signal)
      }
    }))
  }
  return {grants,catalog,available,async close(){
    await Promise.allSettled([...clients.values()].map(async pending=>(await pending).client.close()))
  }}
}

// Re-evaluating a handler for a SQLite answer must never resubmit a
// remote write. Memoize calls by ordinal for just this one interaction.
export function dispatcher(catalog,mode,calls){
  const allowed=new Map(catalog.map(tool=>[tool.path,tool]))
  let index=0
  return async (path,args)=>{
    const tool=allowed.get(path)
    if(!tool || mode==='render') throw Error('Call granted tools inside query() or an action')
    if(tool.kind==='write' && mode!=='confirmed') throw Error('Writes require a confirmed click or submit')
    if(!args || typeof args!=='object' || Array.isArray(args)) throw Error('Expected an argument object')
    const key=JSON.stringify([path,args])
    const slot=index++
    if(!calls[slot]) calls[slot]={key,result:tool.call(args,AbortSignal.timeout(20000))}
    if(calls[slot].key!==key) throw Error('Tool call order changed during replay')
    return calls[slot].result
  }
}
