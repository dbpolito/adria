// Host-side API. Session handles, provider clients and authorization hooks
// stay outside the application VM. Each storage handle owns exactly one app.
const operations=new Map([
  ['validate','validate_app'],['create','create_app'],['load','get_app'],
  ['preview','preview_changes'],['save','update_app'],['render','render_app'],
  ['verify','test_workflow'],['simulate','simulate_action']
])
const supported=new Set([...operations.keys(),'run','share','generate','discover','invoke','workspace'])
const deny=()=>{ throw Error('Access denied') }
const identity=value=>{
  if(!value || ![value.team,value.user].every(s=>typeof s==='string' && s.length)) deny()
  return Object.freeze({team:value.team,user:value.user})
}

export function createEngine(host){
  if(host.version!==1) throw Error('Unsupported Adria host version')
  const usage=new Map()
  async function open(session,app){
    if(typeof app!=='string' || !/^[a-z][a-z0-9_]{0,39}$/.test(app)) deny()
    const owner=identity(await host.identify(session))
    async function check(operation){
      const current=identity(await host.identify(session))
      if(current.team!==owner.team || current.user!==owner.user ||
        await host.authorize(current,app,operation)!==true) deny()
    }
    async function execute(operation,input={},background=false){
      if(!supported.has(operation)) deny()
      const start=performance.now()
      const args=structuredClone(input)
      const stats=usage.get(owner.team)??{active:0,started:0,window:start}
      usage.set(owner.team,stats)
      let outcome='denied',started=false
      try{
        await check(operation)
        const {concurrency=2,perMinute=120}=await host.limits(owner.team)
        if(![concurrency,perMinute].every(n=>Number.isSafeInteger(n) && n>0)) deny()
        if(start-stats.window>=60000){stats.started=0;stats.window=start}
        if(stats.active>=concurrency || stats.started>=perMinute) throw Error('Tenant execution limit')
        stats.active++
        stats.started++
        started=true
        outcome='failed'
        if(args.id!==undefined && args.id!==app) deny()
        const tools=async audience=>{
          await check('discover')
          const list=await host.tools(owner,app,audience)
          return list.filter(tool=>tool.allowed===true && tool.granted===true &&
            (tool.mode==='read' || (audience==='app' && tool.mode==='write')))
        }
        const discover=async audience=>(await tools(audience)).map(({name,mode})=>({name,mode}))
        const invoke=async(audience,name,params)=>{
          await check('invoke')
          const find=async()=>(await tools(audience)).find(t=>t.name===name)??deny()
          const tool=await find()
          const payload=structuredClone(params)
          if(tool.mode==='write'){
            if(typeof tool.version!=='string' || !tool.version) deny()
            if(background || await host.confirm(owner,app,name,structuredClone(payload))!==true) deny()
            const current=await find()
            if(current.mode!=='write' || current.version!==tool.version) deny()
            await check('invoke')
            return current.call(payload)
          }
          await check('invoke')
          return tool.call(payload)
        }
        async function dispatch(){
          if(operation==='discover') return discover('genesis')
          if(operation==='invoke') return invoke('app',args.tool,args.params)
          if(operation==='share') return host.share(owner,app,args)
          if(operation==='generate'){
            const catalog=await discover('genesis')
            await check(operation)
            let remaining=16
            const read=async(name,params)=>{
              if(remaining--<=0) deny()
              await check('generate')
              return invoke('genesis',name,params)
            }
            try{return await host.generate(owner,app,args,{catalog,read})}
            finally{remaining=0}
          }
          const store=await host.storage(owner.team,app)
          await check(operation)
          if(operation==='workspace') return store.workspace()
          if(operation==='run'){
            const {revision,action,state}=args
            const confirmed=args.confirmed===true && typeof action==='string' && action!=='mount'
            if(confirmed){
              if(await host.confirm(owner,app,'action',{revision,action,state:structuredClone(state)})!==true) deny()
              await check(operation)
            }
            return store.action({id:app,revision,action,state,confirmed})
          }
          if(operation==='create' || (operation==='validate' && !args.id)){
            const name=args.source?.trim().match(/^export default function ([A-Za-z_][A-Za-z_0-9]*)\s*\(/)?.[1]
            if(name?.toLowerCase()!==app) deny()
          }else args.id=app
          return store.call(operations.get(operation),args)
        }
        const result=await dispatch()
        await check(operation)
        outcome='ok'
        return result
      }finally{
        if(started) stats.active--
        // A telemetry failure cannot turn a completed write into a retry.
        try{await host.audit({...owner,app,operation,background,outcome,ms:Math.round(performance.now()-start)})}catch{}
      }
    }
    return Object.freeze({
      request:(operation,args)=>execute(operation,args),
      // Capture the original identity, but never a grant or a credential.
      queueRead(tool,params){
        const task=structuredClone({tool,params})
        return ()=>execute('invoke',task,true)
      }
    })
  }
  return Object.freeze({version:1,open})
}
