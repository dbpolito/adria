import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'
import {connections,dispatcher} from './connections.mjs'
import {embedSdk} from './primitives.js'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const sdk=read('context.js')+'\n'+embedSdk(read('sdk.js'))
const normalize=read('normalize.js')
// A VM owns one evaluation. Its only host function suspends; no page
// code is ever evaluated by Node. Resume by ID as concurrent calls finish.
async function execute(exe,source,bindings,dispatch){
  const vm=spawn(exe,['--tool-vm'],{stdio:['pipe','pipe','inherit'],timeout:30000})
  const lines=createInterface({input:vm.stdout})
  const pending=new Map()
  let count=0
  const send=frame=>{
    const text=JSON.stringify(frame)
    if(Buffer.byteLength(text)>4194304) throw Error('Tool frame too large')
    vm.stdin.write(text+'\n')
  }
  vm.stdin.on('error',()=>{})
  vm.on('error',()=>lines.close())
  try {
    send({source,bindings:JSON.stringify(bindings)})
    for await(const line of lines){
      if(line.startsWith('!')) throw Error(line.slice(1))
      if(!line.startsWith('@')) return JSON.parse(line)
      const batch=JSON.parse(line.slice(1))
      if(!dispatch || batch.length>24) throw Error('Unexpected tool call or batch too large')
      for(const {call_id:id,args} of batch){
        if(pending.has(id)) continue
        if(++count>24) throw Error('Too many tool calls')
        pending.set(id,dispatch(...args).then(value=>({id,failed:false,value:JSON.stringify(value)}),
          error=>({id,failed:true,value:JSON.stringify(String(error.message).slice(0,512))})))
      }
      const settled=await Promise.race(pending.values())
      pending.delete(settled.id)
      send(settled)
    }
    throw Error('Adria tool VM stopped or timed out')
  } finally {vm.stdin.end();vm.kill()}
}

function describe({path,kind,description,input}){
  const access=path.split('.').map(key=>key.includes('-')?'['+JSON.stringify(key)+']':'.'+key).join('')
  return {path:'tools'+access,kind,description,input,signature:'(input: '+JSON.stringify(input)+') => Promise<unknown>'}
}

// Keep migration functions outside the scope of linked pages, as in
// worker.blood.in. All page source runs inside PsychoScript.
function link(program){
  let code=program.trim().slice(15).replace(/;$/,'')
  const files=[]
  if(code.includes(' auto\n') && code.includes('\n// @adria-page ')){
    const [head,body]=code.split('\n// @adria-main\n')
    const [start,...blocks]=head.split('\n// @adria-page ')
    code=start
    for(const block of blocks){
      const at=block.indexOf('\n')
      const name=block.slice(0,at)
      if(name.endsWith(' auto')) files.push(`[${JSON.stringify(name.slice(0,-5))},${block.slice(at+1)}\n]`)
      else code+='\n'+block.slice(at+1)
    }
    code+='\n'+body
  }
  return {code,files:`[${files.join(',')}]`}
}

function sourceFor(program){
  const {code,files}=link(program)
  return `${sdk}
    let active=false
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
      searched=true
      if(typeof options==="string") options={query:options}
      const {namespace,query="",offset=0,limit=100}=options
      const matches=catalog.filter(t=>(!namespace || t.names[0]===namespace) &&
        (t.path+" "+t.description).toLowerCase().includes(query.toLowerCase()))
      const items=matches.slice(offset,offset+limit)
      const remaining=Math.max(0,matches.length-offset-items.length)
      return {items,remaining,next:remaining?{offset:offset+items.length}:null}
    }
    const loaders=new Map(), refresh=new Set()
    const cached=new Map(JSON.parse(cacheJSON))
    function query(key,load){
      if(typeof key!=="string" || !key || key.length>256 || typeof load!=="function")
        throw Error("Use query(name, async loader)")
      loaders.set(key,load)
      const item=cached.get(key)
      return {loading:!item || refresh.has(key),data:item?.data,error:item?.error,
        refresh:()=>refresh.add(key)}
    }
    try {
      const patches=await renderPage((${code}\n),{state,initialState,event,widget,update,batch,literal,
        files:${files},answers:JSON.parse(inputJSON).answers,tools,query,search,
        beforeRender:()=>{active=false;loaders.clear()},beforeAction:()=>{active=true}})
      if(loadKey){
        const load=loaders.get(loadKey)
        if(!load) throw Error("Query disappeared")
        active=true
        return JSON.stringify({data:await load()})
      }
      return JSON.stringify({patches,keys:[...loaders.keys()],refresh:[...refresh],searched})
    } catch(e){
      if(e?.request) return JSON.stringify({request:e.request})
      throw e
    }`
}

export function connectedPages(host,exe){
  const pages=new Map()
  return async request=>{
    const {id,action,widgets,answers=[]}=request
    const widget=widgets.find(w=>w.id===id)
    const program=widget.program
    let page=pages.get(id)
    if(page?.program!==program){
      page={program,source:sourceFor(program),cache:new Map(),pending:new Map(),calls:[]}
      pages.set(id,page)
    }
    const {cache,pending,source}=page
    // Keep a stable view across SQLite replays, even if a loader settles
    // while the VM is rendering a previous snapshot.
    if(!answers.length || !page.snapshot){
      page.calls=[]
      page.snapshot=new Map(cache)
    }
    if(request.catalog) return '#'+JSON.stringify((await host.catalog(id)).map(describe))
    let catalog=host.available && action==='mount' && !request.wait
      ?host.available(id):await host.catalog(id)
    const inputJSON=JSON.stringify({id,event:action,answers,widgets:widgets.map(w=>({
      id:w.id,state:w.state??{},initialState:w.initialState
    }))})
    const mode=action==='mount'?'render':request.confirmed && /^(onClick|onSubmit):/.test(action)?'confirmed':'action'
    async function evaluate(loadKey=''){
      const list=loadKey?await host.catalog(id):catalog
      const dispatch=dispatcher(list,loadKey?'load':mode,loadKey?[]:page.calls)
      const bindings={inputJSON,cacheJSON:JSON.stringify([...page.snapshot]),loadKey,
        catalog:list.map(t=>({...describe(t),names:t.path.split('.')}))}
      return JSON.parse(await execute(exe,source,bindings,dispatch))
    }
    let result=await evaluate()
    const discovery=result.searched && catalog.some(t=>t.provisional)
    if(discovery && !request.defer){
      catalog=await host.catalog(id)
      result=await evaluate()
    }
    if(result.request) return '@'+JSON.stringify(result.request)
    for(const key of result.refresh){
      cache.delete(key)
      page.snapshot.delete(key)
      pending.delete(key)
    }
    if(result.keys.length>8) throw Error('Use at most eight queries per page')
    for(const key of result.keys){
      if(cache.has(key) || pending.has(key) || request.defer || action!=='mount') continue
      if(pending.size>=8) break
      const task=evaluate(key).then(value=>{
        if(value.request || !Object.hasOwn(value,'data')) throw Error('Return data from query(); use db in the page or handler')
        if(Buffer.byteLength(JSON.stringify(value))>262144) throw Error('Query result exceeds 256 KiB')
        return value
      }).catch(error=>({error:error.message.slice(0,512)})).then(value=>{
        if(pending.get(key)!==task) return
        if(cache.size>=16) cache.delete(cache.keys().next().value)
        cache.set(key,value)
        pending.delete(key)
      })
      pending.set(key,task)
    }
    if(request.wait && result.keys.some(key=>!page.snapshot.has(key))){
      await Promise.all(pending.values())
      page.snapshot=new Map(cache)
      result=await evaluate()
      if(result.request) return '@'+JSON.stringify(result.request)
    }
    const loading=(discovery && request.defer) || result.keys.some(key=>!page.snapshot.has(key))
    const reply=await execute(exe,normalize,{inputJSON:JSON.stringify(request),outputJSON:JSON.stringify(result.patches)})
    return (loading?'~':'')+reply
  }
}

async function serve(file,exe){
  const host=connections(file)
  const run=connectedPages(host,exe)
  let child,lines
  const close=async()=>{
    child?.stdin.end()
    await host.close()
  }
  process.once('SIGTERM',()=>close().finally(()=>process.exit()))
  try {
    for await(const line of createInterface({input:process.stdin})){
      try {
        const request=JSON.parse(line)
        const current=request.widgets.find(w=>w.id===request.id)
        let reply
        if(host.grants.has(request.id) && current.program?.startsWith('export default function') && !request.resultField){
          reply=await run(request)
        } else {
          if(request.catalog) throw Error('This application has no tool grants')
          if(!child){
            child=spawn(exe,['--worker'],{stdio:['pipe','pipe','ignore']})
            lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
          }
          child.stdin.write(line+'\n')
          reply=(await lines.next()).value
          if(!reply) throw Error('Page worker stopped')
        }
        if(Buffer.byteLength(reply)>524288) throw Error('Tool response too large')
        process.stdout.write(reply+'\n')
      } catch(error){
        process.stdout.write('!'+error.message.replace(/[\r\n]+/g,' ').slice(0,1024)+'\n')
      }
    }
  } finally {await close()}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [file,exe]=process.argv.slice(2)
  if(exe) await serve(file,exe)
  else {
    const host=connections(file)
    try {
      for(const app of host.grants.keys()){
        const catalog=await host.catalog(app)
        console.log(app,JSON.stringify(catalog.map(describe),null,2))
      }
    } finally {await host.close()}
  }
}
