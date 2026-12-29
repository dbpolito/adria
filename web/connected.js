import {start} from './host.js'
import {chooseAttachment} from './attachment.js'

const code=location.hash.slice(1)
history.replaceState(null,'','/')
let token=sessionStorage.getItem('adria'),load,current,pending=false,latest=0,draft,timer,selected,wakeup,deferred
const surface=document.querySelector('#surface')
const error=document.querySelector('#error')
let hide
function notice(text){
  clearTimeout(hide)
  error.hidden=false
  error.textContent=text
  hide=setTimeout(()=>error.hidden=true,6000)
}
async function api(path,body,auth=token){
  const response=await fetch('/api/v1/'+path,{
    headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},
    method:body===undefined?'GET':'POST',body:JSON.stringify(body),redirect:'error'
  })
  const data=await response.json()
  if(!response.ok) throw Error(data.error||`Request failed (${response.status})`)
  return data
}
function install(next){
  if(current && next.revision<current.revision) return
  const {cardDialog,...workspace}=next
  current=workspace
  load(':'+JSON.stringify(next.connected),false)
  if(cardDialog) load('!'+JSON.stringify(cardDialog),false)
  schedule()
}
function schedule(){
  clearTimeout(wakeup)
  const id=selected,delay=current.refresh?.[id]
  if(delay) wakeup=setTimeout(()=>{
    if(pending || draft || document.hidden || id!==selected) return schedule()
    commit({id,action:'mount'})
  },Math.max(delay,300))
}
async function refresh(){
  if(pending || draft || latest<=current.revision) return
  const next=await api('workspace')
  if(!pending && !draft && next.revision>current.revision) install(next)
}
async function events(){
  for(;;){
    try{
      const response=await fetch('/api/v1/events',{headers:{Authorization:'Bearer '+token},redirect:'error'})
      if(response.status===401){ notice('Session expired. Open a new pairing link.'); return }
      if(!response.ok) throw Error('Connection lost')
      let buffer=''
      for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
        buffer+=chunk
        const entries=buffer.split('\n\n')
        buffer=entries.pop()
        for(const entry of entries){
          const line=entry.split('\n').find(value=>value.startsWith('data: '))
          if(!line) continue
          const {revision,notice:message}=JSON.parse(line.slice(6))
          if(message) load('~'+message,false)
          latest=Math.max(latest,revision)
          await refresh()
        }
      }
    }catch{ notice('Reconnecting to Adria…') }
    await new Promise(resolve=>setTimeout(resolve,1500))
  }
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
async function commit(change){
  clearTimeout(timer)
  draft=null
  pending=true
  try{
    const next=await api(change.widgets?'layout':'actions',{revision:current.revision,...change})
    if(change.action) install(next)
    else { current=next; schedule() }
  }catch(e){
    notice(e.message)
    // Never repeat an action whose response was lost.
    deferred=null
    install(await api('workspace').catch(()=>current))
  }finally{
    pending=false
    // An edit or click can arrive while a debounced field save is in flight.
    // Compare that frame with the new revision, even if the UI is now idle.
    const frame=deferred
    deferred=null
    if(frame && !change.action) changes(frame)
    refresh().catch(e=>notice(e.message))
  }
}
function update(frame){
  const {copySource,corner,groupHandle,panel,light}=frame
  document.body.classList.toggle('light',!!light)
  document.querySelector('#loading')?.remove()
  if(panel==='attachment') chooseAttachment(name=>load('+'+name,false))
  surface.style.cursor=corner?'nwse-resize':groupHandle?'grab':''
  if(copySource) navigator.clipboard.writeText(copySource).catch(()=>prompt('Copy source',copySource))
  if(selected!==frame.selected){ selected=frame.selected; schedule() }
  if(pending){ deferred=frame; return }
  changes(frame)
}
function changes(frame){
  const {action,resultField,confirmed,bindings,layout}=frame
  const widgets=current.connected.widgets
  let change
  if(selected){
    const before=widgets.find(w=>w.id===selected)?.state||{}
    const state=Object.fromEntries(Object.entries(bindings).filter(([key,value])=>!same(before[key],value)))
    if(action || Object.keys(state).length) change={id:selected,state,action,resultField,confirmed}
  }else if(layout){
    const changed=layout.filter(({id,position,dimensions,group})=>{
      const widget=widgets.find(w=>w.id===id)
      return widget && ((widget.group||'')!==group||!same(widget.position,position)||!same(widget.dimensions||[],dimensions))
    })
    if(changed.length) change={widgets:changed}
  }
  if((action || layout) && change) return void commit(change)
  if(change && !same(change,draft)){
    clearTimeout(timer)
    draft=change
    timer=setTimeout(()=>commit(change),350)
  }else if(!change && draft?.id===selected){
    clearTimeout(timer)
    draft=null
  }
}

// Keep workspace administration outside the application sandbox.
function controls(){
  const style=document.createElement('style')
  style.textContent=`
    #server {position:fixed;bottom:14px;right:14px}
    #server,dialog button,dialog input,dialog select {color:inherit;background:#21243a;border:1px solid #464861;border-radius:9px;padding:9px 12px;font:inherit}
    #server,dialog button {cursor:pointer}
    dialog {color:#ececfa;background:#111424;border:1px solid #383953;border-radius:16px;width:min(510px,85vw);padding:20px}
    dialog::backdrop {background:#03040b88}
    dialog nav,dialog form,dialog section {display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;align-items:center}
    dialog input {flex:1;min-width:100px}
    dialog p {white-space:pre-wrap;overflow-wrap:anywhere}
    dialog article {max-height:48vh;overflow:auto}
    dialog .user-message {margin-left:12%;background:#353051;padding:10px 14px;border-radius:12px}
    dialog details {background:#39242c;padding:10px;border-radius:8px;margin:8px 0}
    dialog summary {color:#ffa5af;cursor:pointer}
    dialog .activity,dialog .call {background:transparent;padding:0;margin:12px 0}
    dialog .activity>summary {color:#b8b7c1;font-size:13px}
    dialog .activity .failed {color:#ffa5af}
    dialog .calls {border-left:2px solid #373741;padding-left:12px;margin-left:5px}
    dialog .call>summary {color:#ececfa;overflow-wrap:anywhere;font-size:13px}
    dialog .call p {background:#202127;border:1px solid #353640;border-radius:8px;padding:10px;font:13px/1.5 monospace}
    dialog select {max-width:100%}
    dialog button:hover,#server:hover {background:#373451}
    #error {z-index:10;pointer-events:none}`
  const dialog=document.createElement('dialog')
  dialog.innerHTML=`<nav></nav><section></section><article></article><p role="status"></p><form></form>`
  const [nav,options,list,status,form]=dialog.children
  function button(parent,label,run){
    const el=document.createElement('button')
    el.textContent=label
    el.type='button'
    el.onclick=()=>Promise.resolve().then(run).catch(e=>status.textContent=e.message)
    parent.append(el)
    return el
  }
  function line(text){
    const el=document.createElement('p')
    el.textContent=text
    list.append(el)
    return el
  }
  function disclosure(parent,key,label,expanded,style=''){
    const detail=document.createElement('details')
    detail.dataset.key=key
    detail.open=expanded.has(key)
    detail.className=style
    const summary=document.createElement('summary')
    summary.textContent=label
    detail.append(summary)
    parent.append(detail)
    return detail
  }
  function callBody(detail,text,failed){
    const body=document.createElement('p')
    body.textContent=text
    detail.append(body)
    if(failed) button(detail,'Copy error',async()=>{
      await navigator.clipboard.writeText(text)
      status.textContent='Error copied'
    })
  }
  function activity(calls,start,expanded){
    const parts=[]
    for(const kind of ['read','edit','check','command','tool']){
      const count=calls.filter(call=>(call.category||'tool')===kind).length
      if(count) parts.push(`${count} ${kind==='tool'?'tool call':kind}${count===1?'':'s'}`)
    }
    const running=calls.filter(call=>['pending','in_progress'].includes(call.status)).length
    if(running) parts.push(`${running} running`)
    const group=disclosure(list,`group-${calls[0].serial??start}`,parts.join(' · '),expanded,'activity')
    const failures=calls.filter(call=>call.role==='Tool failed').length
    if(failures){
      const badge=document.createElement('span')
      badge.className='failed'
      badge.textContent=` · ${failures} failed`
      group.firstChild.append(badge)
    }
    const tree=document.createElement('div')
    tree.className='calls'
    group.append(tree)
    calls.forEach((call,index)=>{
      const failed=call.role==='Tool failed'
      const name=(call.title||'Tool').replace(/^adria_/,'').replaceAll('_',' ')
      const state=failed?'Failed':({pending:'Pending',in_progress:'Running',completed:'Completed',interrupted:'Interrupted'})[call.status]||'Finished'
      const row=disclosure(tree,`call-${call.serial??start+index}`,`${name} · ${state}`,expanded,'call')
      if(failed) row.firstChild.className='failed'
      callBody(row,call.text,failed)
    })
  }
  let tab,timeout,model,follow=true
  async function show(name){
    clearTimeout(timeout)
    tab=name
    const data=await api(name)
    if(tab!==name || !dialog.open) return
    const top=list.scrollTop
    const pinned=follow || list.scrollHeight-list.clientHeight-top<8
    const expanded=new Set([...list.querySelectorAll('details[open]')].map(el=>el.dataset.key))
    options.replaceChildren()
    list.replaceChildren()
    status.textContent=name==='session' && data.messages.length ? '' : data.status||data.notice||''
    const send=async (path,body)=>{await api(path,body); await show(name)}
    if(name==='session'){
      if(data.preparing) status.textContent='Loading models…'
      else if(data.setupError) status.textContent=data.setupError
      model=data.model
      if(!data.busy){
        const reset=async values=>{
          await api('session/new',{revision:current.revision,...values})
          await send('session/prepare',{revision:current.revision})
        }
        for(const [values,value,change] of [
          [data.agents,data.agent,agent=>reset({agent})],
          [data.models,data.model,name=>{model=name}]
        ]){
          if(!values.length) continue
          const select=document.createElement('select')
          for(const name of values) select.add(new Option(name,name,false,name===value))
          select.onchange=()=>Promise.resolve(change(select.value)).catch(e=>status.textContent=e.message)
          select.setAttribute('aria-label',values===data.models?'Model':'Agent')
          if(values===data.models){
            const search=document.createElement('input')
            search.type='search'
            search.placeholder='Search models…'
            search.oninput=()=>{
              const query=search.value.trim().toLowerCase()
              select.replaceChildren()
              for(const id of values.filter(id=>id.toLowerCase().includes(query)))
                select.add(new Option(id,id,false,id===model))
              select.disabled=!select.length
              if(select.disabled) select.add(new Option('No matching models'))
              else model=select.value
            }
            options.append(search)
          }
          options.append(select)
        }
        button(options,data.readonly?'Read only':'Can edit',()=>reset({readonly:!data.readonly}))
        button(options,'New chat',()=>reset({}))
        if(data.undo===current.revision) button(options,'Undo',()=>send('session/undo',{revision:data.undo}))
      }
      const isTool=message=>message?.role==='Tool'||message?.role==='Tool failed'
      for(let i=0;i<data.messages.length;i++){
        const {role,text,serial}=data.messages[i]
        if(isTool(data.messages[i])){
          const start=i
          while(isTool(data.messages[i+1])) i++
          activity(data.messages.slice(start,i+1),start,expanded)
        }else if(role==='Error'||role==='App error'){
          const detail=disclosure(list,`error-${serial??i}`,`${role} · View error`,expanded)
          callBody(detail,text,true)
        }else if(role==='You') line(text).className='user-message'
        else line(role==='Assistant'?text:`${role}: ${text}`)
      }
      if(data.permission){
        line(data.permission)
        for(const allow of [true,false]) button(list,allow?'Allow once':'Deny',()=>send('session/permission',{allow}))
      }
      if(data.busy) button(options,'Cancel',()=>send('session/cancel',{}))
      list.scrollTop=pinned?list.scrollHeight:top
      follow=false
    }else if(name==='connections'){
      for(const row of data.report.rows){
        line(`${row.name} · ${row.kind} · ${row.access} · ${row.read.length+row.write.length} tools`)
        const ops=row.disabled?['enable']:['connect',row.signed?'logout':'login','scope','disable']
        for(const op of ops) button(list,op,()=>{
          const body={op,name:row.name}
          if(op==='scope'){
            const ids=prompt('Allowed app IDs, comma separated. Use * for all.',row.access==='all'?'*':row.selected.join(','))
            if(ids===null) return
            body.access=ids==='*'?'all':'selected'
            body.selected=ids==='*'?[]:ids.split(',').map(id=>id.trim()).filter(Boolean)
          }
          return send(name,body)
        })
      }
      if(data.pending) status.textContent='Waiting for the MCP server…'
    }else{
      line('Background jobs: '+(data.apps.join(', ')||'None scheduled'))
      button(list,data.paused?'Resume':'Pause',()=>send('jobs',{paused:!data.paused}))
    }
    if(data.busy || data.pending || data.preparing) timeout=setTimeout(()=>show(name).catch(e=>status.textContent=e.message),500)
  }
  async function open(name){
    follow=true
    if(!dialog.open) dialog.showModal()
    form.replaceChildren()
    if(name==='session' || name==='connections'){
      const agent=name==='session'
      form.innerHTML=agent?'<input required placeholder="Message the agent"><button>Send</button>':
        '<input required placeholder="Server name"><input required type="url" placeholder="MCP URL"><button>Add</button>'
      form.onsubmit=async event=>{
        event.preventDefault()
        try{
          if(agent) {
            await api('session/prompt',{revision:current.revision,prompt:form[0].value,id:selected,model})
            follow=true
          }
          else await api(name,{op:'add',kind:'remote',name:form[0].value,address:form[1].value})
          form.reset()
          await show(name)
        }catch(e){status.textContent=e.message}
      }
    }
    if(name==='session'){
      tab=name
      model=''
      // A running conversation can be inspected even when setup is busy.
      await api('session/prepare',{revision:current.revision}).catch(()=>{})
      if(tab!==name || !dialog.open) return
    }
    return show(name)
  }
  for(const [label,name] of [['Genesis','session'],['MCP','connections'],['Jobs','jobs']]) button(nav,label,()=>open(name))
  button(nav,'Pair',async()=>{
    const {code}=await api('pairing',{})
    prompt('One-time link for a trusted device (valid for five minutes)',`${location.origin}/#${code}`)
  })
  button(nav,'Close',()=>dialog.close())
  button(document.body,'Server',()=>open('connections')).id='server'
  document.head.append(style)
  document.body.append(dialog)
}
try{
  if(code){
    token=(await api('pair',{},code)).token
    sessionStorage.setItem('adria',token)
  }
  const initial=await api('workspace')
  await start({captureScroll:true,ready(scene){load=scene;install(initial)},update})
  controls()
  events()
}catch(e){
  document.querySelector('#loading')?.remove()
  error.textContent=e.message
  error.hidden=false
}
