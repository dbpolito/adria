// Loopback-only product fixture. Each team has a separate Adria service.
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {createEngine} from '../engine/index.mjs'

const shell=`<!doctype html><title>Kool projects</title>
<style>body{margin:0}nav{height:48px;display:flex;align-items:center;gap:12px;padding-inline:16px}
iframe{display:block;border:0;width:100%;height:calc(100vh - 48px)}</style>
<nav>Kool projects <button>Alpha</button><button>Beta</button></nav><main></main>
<script>
const main=document.querySelector('main')
for(const button of document.querySelectorAll('button')) button.onclick=async()=>{
  main.replaceChildren()
  const reply=await fetch('/select/'+button.textContent,{method:'POST'})
  if(!reply.ok){ main.textContent='Access denied';return }
  const frame=document.createElement('iframe')
  frame.title='Project costs'
  frame.src=await reply.text()
  main.replaceChildren(frame)
}
</script>`

export async function koolHost(t,teams){
  const session=randomUUID()
  const allowed=new Set(Object.keys(teams))
  const costsAllowed=new Set(allowed)
  const stores=new Map(Object.entries(teams).map(([team,target])=>[team,target.attach()]))
  const frame=(await readFile('web/demo/index.html','utf8'))
    .replace('<html lang="en">','<html lang="en" data-adria-embed="app">')
    .replace('demo.js','connected.js').replace('Examples · Adria','Project costs')
    .replace('Adria workspace','Project costs')
  const assets=new Set(['host.js','window.js','editor.js','render.js','abi.js','trap.js','attachment.js','surface.wasm','ui.wgsl'])
  let active,origin
  const audit=[]
  const engine=createEngine({
    version:1,
    identify:view=>view===active && allowed.has(view.team)?{user:'member',team:view.team}:null,
    authorize:({team},app,op)=>app===teams[team].id && ['workspace','run','discover','invoke'].includes(op),
    tools:({team},app)=>[{name:'kool.project_costs',mode:'read',allowed:costsAllowed.has(team),
      granted:app===teams[team].id,call:teams[team].readCosts}],
    storage:team=>stores.get(team),
    limits:()=>({concurrency:2,perMinute:120}),
    audit:event=>audit.push(event)
  })
  function invalidate(){
    const old=active
    active=null
    for(const stream of old?.streams??[]) stream.end()
  }
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    const json=(status,data)=>res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(data))
    const deny=()=>json(403,{error:'Access denied'})
    const path=req.url
    const post=req.method==='POST'
    if(req.headers.cookie!==`session=${session}` || (post && req.headers.origin!==origin)) return deny()
    if(!post && path==='/') return res.writeHead(200,{'Content-Type':'text/html'}).end(shell)
    if(post && path.startsWith('/select/')){
      invalidate()
      const team=path.slice(8)
      if(!allowed.has(team)) return deny()
      active={team,prefix:`/app/${randomUUID()}/`,streams:new Set()}
      active.engine=await engine.open(active,teams[team].id)
      return res.end(active.prefix)
    }
    const view=active
    if(!view || !allowed.has(view.team) || !path.startsWith(view.prefix)) return deny()
    const target=teams[view.team]
    const route=path.slice(view.prefix.length)
    try{
      if(!post && !route) return res.writeHead(200,{'Content-Type':'text/html'}).end(frame)
      if(!post && (assets.has(route) || route==='connected.js')){
        const data=route==='connected.js'?
          (await readFile('web/connected.js','utf8')).replace('/* Kit host styles */',await readFile('kit/host.css','utf8')):
          await readFile('docs/assets/live/'+route)
        return res.writeHead(200,{'Content-Type':route.endsWith('.wasm')?'application/wasm':'text/javascript'}).end(data)
      }
      if(!post && route==='api/v1/events'){
        const upstream=await target.client.events()
        if(view!==active){await upstream.body.cancel();return deny()}
        res.writeHead(200,{'Content-Type':'text/event-stream'})
        res.flushHeaders()
        view.streams.add(res)
        const reader=upstream.body.getReader()
        res.on('close',()=>{view.streams.delete(res);reader.cancel().catch(()=>{})})
        while(view===active && !res.destroyed){
          const {done,value}=await reader.read()
          if(done || view!==active) break
          res.write(value)
        }
        return res.end()
      }
      let result
      if(!post && route==='api/v1/workspace') result=await view.engine.request('workspace')
      else if(post && route==='api/v1/actions'){
        let body=''
        for await(const chunk of req.setEncoding('utf8')){
          body+=chunk
          if(body.length>4096) return deny()
        }
        const {id,revision,action,state={}}=JSON.parse(body)
        if(view!==active || id!==target.id || ![undefined,'mount','onClick:refresh'].includes(action) ||
           Object.keys(state).some(key=>key!=='filter') || (state.filter!==undefined && typeof state.filter!=='string')) return deny()
        result=await view.engine.request('run',{id,revision,action,state})
      }else return deny()
      if(view!==active || result.connected.widgets.length!==1 || result.connected.widgets[0].id!==target.id) return deny()
      json(200,result)
    }catch{
      if(res.headersSent) res.end()
      else json(502,{error:'Project service unavailable'})
    }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  origin=`http://127.0.0.1:${server.address().port}`
  t.after(()=>{invalidate();server.close();server.closeAllConnections()})
  return {
    origin,audit,cookie:{name:'session',value:session,url:origin,httpOnly:true,sameSite:'Strict'},
    revokeCosts(team){costsAllowed.delete(team)},
    revoke(team){allowed.delete(team);if(active?.team===team) invalidate()},
    disconnect(){for(const stream of active.streams) stream.end()}
  }
}
