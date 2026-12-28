import {start} from './host.js'
import {createEditor} from './code.js'
import {chooseAttachment} from './attachment.js'
import {backupDialog} from './backup.js'

const el=id=>document.getElementById(id)
const recipe=new URLSearchParams(location.search).get('recipe')
const route=recipe ?? location.search.slice(1)
let original, related, database=[]
let gallery, galleryPage, galleryPart='Script', browsing=route==='browse'
const surface=el('surface')
let light=false, current, load, worker, timeout, pending=false

function fail(error) {
  el('error').textContent=error.message ?? String(error)
  el('error').hidden=false
}

function show(widget,notification) {
  // Long task lists and contact editors can outgrow their iframe. Keep the
  // scroll container in the host so the worker sees the original page tree.
  const {trail,...content}=widget.detail
  const view=recipe ? {...widget,detail:{scroll:[content],trail,height:parseInt(surface.style.height)-(trail?.length?74:32)}} : widget
  const board={title:'Playground',widgets:[view,...related]}
  const scene=JSON.stringify(browsing?{gallery,scene:board,part:galleryPart}:notification?{scene:board,notification}:board)
  const previous=current
  current=widget
  try { load(scene,light) }
  catch(error) { current=previous; throw error }
}

function evaluate(widget,action,resultField,changes=database) {
  if(pending) return
  pending=true
  el('error').hidden=true
  for(const id of ['run','reset','theme','edit','backup']) el(id).disabled=true
  surface.inert=true
  function finish(error,result,writes,notification,cardDialog) {
    clearTimeout(timeout)
    pending=false
    surface.inert=false
    for(const id of ['run','reset','theme','edit','backup']) el(id).disabled=false
    try {
      if(error) throw error
      show(result,notification)
      if(cardDialog) load('!'+JSON.stringify(cardDialog),light)
      database=writes
    } catch(err) {
      fail(err)
      if(current) show(current)
    }
  }
  try {
    worker ??= new Worker(globalThis.adriaWorkerURL ?? './evaluate.js',{type:'module'})
  } catch(error){finish(error);return}
  worker.onmessage=({data})=>finish(data.error?Error(data.error):null,data.widget,data.changes,data.notification,data.cardDialog)
  worker.onerror=()=>{ worker.terminate();worker=null;finish(Error('Could not load PsychoScript.')) }
  timeout=setTimeout(()=>{
    worker.terminate()
    worker=null
    finish(Error('Script timed out.'))
  },5000)
  worker.postMessage({widget,action,resultField,changes})
}

function editValue(panel,binding) {
  const dialog=el('panel')
  el('panel-title').textContent=panel+' · Browser preview'
  el('value').value=current.state[binding]
  dialog.returnValue='cancel'
  dialog.onclose=()=>{
    if(dialog.returnValue!=='apply') return
    try {
      show({...current,state:{...current.state,[binding]:el('value').value}})
      el('error').hidden=true
    } catch(error){ fail(error) }
  }
  dialog.showModal()
}

async function init(){
  const catalog=await fetch(recipe ? './recipes.json' : './catalog.json').then(r=>r.json())
  const initial=el('initial')
  function run(changes=[]){
    if(browsing) return
    let state
    try {
      state=JSON.parse(initial.value)
      if(!state || typeof state!=='object' || Array.isArray(state)) throw Error('Expected a JSON object.')
    } catch(error){
      fail(Error(`Initial JSON: ${error.message}`))
      return
    }
    evaluate({...original,initialState:structuredClone(state),state,program:source.value},'mount','',changes)
  }
  const source=createEditor(el('source'),()=>run())
  function restore(){
    source.value=original.program
    initial.value=JSON.stringify(original.initialState ?? original.state ?? {},null,2)
  }
  function playground(key){
    if(!Object.hasOwn(catalog,key)) throw Error('Unknown example')
    const {height,widgets}=catalog[key]
    ;[original,...related]=widgets
    surface.style.height=`${height}px`
    surface.style.minWidth=['kanban','table','sheet','planner'].includes(key)?'420px':recipe?'320px':'270px'
    restore()
    if(load){show(original);run()}
  }
  if(browsing){
    const {widgets}=await fetch('./gallery.json').then(r=>r.json())
    widgets[0].initialState ??= structuredClone(widgets[0].state)
    gallery=Object.fromEntries(Object.values(catalog).map(({widgets:[page]})=>[
      page.title,{source:page.program,fields:Object.keys(page.state)}
    ]))
    function browse(){
      browsing=true
      document.body.classList.add('gallery')
      el('heading').textContent='Gallery'
      el('edit').textContent='Edit example'
      el('error').hidden=true
      surface.style.height=''
      surface.style.minWidth='310px'
      ;[original,...related]=widgets
      if(galleryPage) show(galleryPage)
    }
    browse()
    el('edit').disabled=true
    el('edit').hidden=false
    el('edit').onclick=()=>{
      if(!browsing){browse();return}
      galleryPage=current
      browsing=false
      document.body.classList.remove('gallery')
      el('heading').textContent=current.state.component
      el('edit').textContent='Back to gallery'
      playground(current.state.component.toLowerCase())
      source.measure()
    }
  }else playground(route)
  const stop=await start({
    ready(setScene){ load=setScene; show(original);el('edit').disabled=false },
    update({state,action,resultField,panel,binding,galleryPart:part,copySource}){
      current={...current,state}
      if(copySource!==undefined) copyText(copySource)
      if(browsing){
        if(part) galleryPart=part
      }else{
        const json=JSON.stringify(state,null,2)
        if(el('state').textContent!==json) el('state').textContent=json
      }
      if(panel==='attachment') chooseAttachment(name=>load('+'+name,light))
      else if(panel) editValue(panel,binding)
      if(action&&!pending) evaluate(current,action,resultField)
    }
  })
  el('reset').onclick=()=>{ restore();run() }
  initial.onkeydown=event=>{
    if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){
      event.preventDefault()
      run()
    }
  }
  el('run').onclick=()=>run()
  el('backup').onclick=()=>backupDialog(recipe,{format:'adria-preview-2',state:current.state,database},snapshot=>{
    const versioned=snapshot.format==='adria-preview-2' && Array.isArray(snapshot.database)
    source.value=original.program
    initial.value=JSON.stringify(versioned?snapshot.state:snapshot,null,2)
    run(versioned?snapshot.database:[])
  })
  for(const id of ['script','values']) el(id).onclick=()=>{
    const editing=id==='script'
    el('source').hidden=!editing
    el('format').hidden=!editing
    el('backup').hidden=editing || !recipe || !globalThis.crypto?.subtle
    if(editing) source.measure()
    el('states').hidden=editing
    el('script').setAttribute('aria-pressed',String(editing))
    el('values').setAttribute('aria-pressed',String(!editing))
  }
  el('format').onclick=async()=>{
    el('error').hidden=true
    try { await source.format() } catch(error){ fail(error) }
  }
  el('theme').onclick=()=>{
    light=!light
    document.body.classList.toggle('light',light)
    el('theme').textContent=light?'Dark':'Light'
    show(current)
  }
  el('width').onclick=()=>{
    const narrow=el('width').getAttribute('aria-pressed')!=='true'
    el('width').setAttribute('aria-pressed',String(narrow))
    surface.style.maxWidth=narrow?'420px':'none'
  }
  addEventListener('pagehide',e=>{if(!e.persisted){stop();source.destroy();worker?.terminate();clearTimeout(timeout)}})
  run()
}
async function copyText(text){
  try{
    await navigator.clipboard.writeText(text)
  }catch{
    const field=document.createElement('textarea')
    field.value=text
    field.style.position='fixed'
    field.style.top='0'
    document.body.append(field)
    field.select()
    try{
      if(!document.execCommand('copy')) throw Error('Clipboard unavailable')
    }catch(error){fail(error)}
    finally{field.remove()}
  }
}
init().catch(fail)
