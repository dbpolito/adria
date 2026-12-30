import {start} from './host.js'
import {chooseAttachment} from './attachment.js'

// A single-app host owns authentication and serves a scoped API alongside
// the frame. Never forward a workspace pairing token to that host.
const embedOptions=document.documentElement.dataset
const mode=embedOptions.adriaEmbed || (embedOptions.adriaApp!==undefined?'app':'')
if(!['','app','collection','genesis'].includes(mode)) throw Error('Unknown Adria embed mode')
const embedded=!!mode
const genesis=mode==='genesis'
function hostEvent(type,detail){
  if(embedded && parent!==window) parent.postMessage({adria:1,type,...detail},location.origin)
}
const code=embedded?'':location.hash.slice(1)
if(!embedded) history.replaceState(null,'','/')
let token=embedded?null:sessionStorage.getItem('adria'),load,current,pending=false,latest=0,draft,timer,selected,wakeup,deferred
const endpoint=embedded?'./api/v1/':'/api/v1/'
const authorization=auth=>embedded?{}:{Authorization:'Bearer '+auth}
function expired(){
  if(embedded) location.replace('about:blank')
  else notice('Session expired. Open a new pairing link.')
}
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
  const response=await fetch(endpoint+path,{
    headers:{...authorization(auth),'Content-Type':'application/json'},
    method:body===undefined?'GET':'POST',body:JSON.stringify(body),redirect:'error'
  })
  if(embedded && [401,403].includes(response.status)) expired()
  const data=await response.json()
  if(!response.ok) throw Error(data.error||`Request failed (${response.status})`)
  return data
}
function install(next){
  if(current && next.revision<current.revision) return
  const {cardDialog,...workspace}=next
  current=workspace
  const scene=genesis?{title:'Genesis',widgets:[]}:next.connected
  load((mode==='app'?';':':')+JSON.stringify(scene),embedded && embedOptions.adriaTheme==='light')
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
      const response=await fetch(endpoint+'events',{headers:authorization(token),redirect:'error'})
      if(response.status===401 || response.status===403){ expired(); return }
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
          if(message){
            hostEvent('notification',{message})
            if(!genesis) load('~'+message,false)
          }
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
let kitSignature
function update(frame){
  if(frame.kit){
    const signature=JSON.stringify(frame.kit)
    if(kitSignature!==signature){
      for(const [key,value] of Object.entries(frame.kit))
        document.body.style.setProperty('--kit-'+key,embedded?`var(--adria-${key},${value})`:value)
      kitSignature=signature
    }
  }
  const {copySource,corner,groupHandle,panel,light}=frame
  document.body.classList.toggle('light',!!light)
  document.querySelector('#loading')?.remove()
  if(panel==='attachment') chooseAttachment(name=>load('+'+name,false))
  surface.style.cursor=corner?'nwse-resize':groupHandle?'grab':''
  if(copySource) Promise.resolve().then(()=>navigator.clipboard.writeText(copySource))
    .catch(()=>hostField('Copy source',copySource,true))
  if(selected!==frame.selected){
    selected=frame.selected
    hostEvent('navigate',{id:selected??null})
    schedule()
  }
  if(mode==='genesis') return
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

// Use a separate trusted dialog for pairing links and access changes. Closing
// the dialog (including Escape) must never submit an access change.
function hostField(title,value,readOnly=false){
  const dialog=document.createElement('dialog')
  dialog.className='kit-panel'
  dialog.setAttribute('aria-label',title)
  const form=document.createElement('form')
  form.method='dialog'
  const label=document.createElement('label')
  label.textContent=title
  const input=document.createElement('input')
  input.value=value
  input.readOnly=readOnly
  input.setAttribute('aria-label',title)
  label.append(input)
  const close=document.createElement('button')
  close.type='button'
  close.textContent=readOnly?'Close':'Cancel'
  close.onclick=()=>dialog.close()
  form.append(label,close)
  if(!readOnly){
    const save=document.createElement('button')
    save.className='primary'
    save.value='save'
    save.textContent='Save selection'
    form.append(save)
  }
  dialog.append(form)
  document.body.append(dialog)
  return new Promise(resolve=>{
    dialog.onclose=()=>{
      dialog.remove()
      resolve(dialog.returnValue==='save'?input.value:null)
    }
    dialog.showModal()
    input.select()
  })
}

// Keep workspace administration outside the application sandbox.
function controls(){
  const style=document.createElement('style')
  style.textContent=`/* Kit host styles */
    #server {position:fixed;bottom:14px;right:14px}
    #error {z-index:10;pointer-events:none}`
  error.classList.add('kit-notice')
  const dialog=document.createElement('dialog')
  dialog.className='kit-panel'
  dialog.setAttribute('aria-label','Workspace administration')
  dialog.innerHTML=`<nav></nav><section></section><article></article><p role="status"></p><form></form>`
  const [nav,options,list,status,form]=dialog.children
  function button(parent,label,run,primary=false){
    const el=document.createElement('button')
    el.textContent=label
    el.type='button'
    if(primary) el.className='primary'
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
        for(const allow of [true,false]) button(list,allow?'Allow once':'Deny',()=>send('session/permission',{allow}),allow)
      }
      if(data.busy) button(options,'Cancel',()=>send('session/cancel',{}))
      list.scrollTop=pinned?list.scrollHeight:top
      follow=false
    }else if(name==='connections'){
      for(const row of data.report.rows){
        line(`${row.name} · ${row.kind} · ${row.access} · ${row.read.length+row.write.length} tools`)
        const ops=row.disabled?['enable']:['connect',row.signed?'logout':'login','scope','disable']
        for(const op of ops) button(list,op,async()=>{
          const body={op,name:row.name}
          if(op==='scope'){
            const ids=await hostField('Allowed app IDs, comma separated. Use * for all.',row.access==='all'?'*':row.selected.join(','))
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
    for(const el of nav.querySelectorAll('[data-tab]')) el.setAttribute('aria-pressed',String(el.dataset.tab===name))
    if(!dialog.open) dialog.showModal()
    form.replaceChildren()
    if(name==='session' || name==='connections'){
      const agent=name==='session'
      form.innerHTML=agent?'<input required placeholder="Message the agent"><button class="primary">Send</button>':
        '<input required placeholder="Server name"><input required type="url" placeholder="MCP URL"><button class="primary">Add</button>'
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
  if(genesis){
    const title=embedOptions.adriaBrand || 'Genesis'
    dialog.setAttribute('aria-label',title)
    nav.textContent=title
    dialog.oncancel=e=>{e.preventDefault();hostEvent('back',{})}
    document.head.append(style)
    document.body.append(dialog)
    surface.inert=true
    surface.style.visibility='hidden'
    return open('session')
  }
  for(const [label,name] of [['Genesis','session'],['MCP','connections'],['Jobs','jobs']]) button(nav,label,()=>open(name)).dataset.tab=name
  button(nav,'Pair',async()=>{
    const {code}=await api('pairing',{})
    await hostField('One-time link for a trusted device (valid for five minutes)',`${location.origin}/#${code}`,true)
  })
  button(nav,'Close',()=>dialog.close())
  const launcher=button(document.body,'Server',()=>open('connections'))
  launcher.id='server'
  launcher.className='kit-launcher'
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
  if(!embedded || genesis) await controls()
  events()
}catch(e){
  document.querySelector('#loading')?.remove()
  error.textContent=e.message
  error.hidden=false
}
