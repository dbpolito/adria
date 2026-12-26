import {start} from './host.js'
import {createEditor} from './code.js'

const el=id=>document.getElementById(id)
const route=location.search.slice(1)
let original, related
const surface=el('surface')
let light=false, current, load, worker, timeout, pending=false

function fail(error) {
  el('error').textContent=error.message ?? String(error)
  el('error').hidden=false
}

function show(widget) {
  const scene=JSON.stringify({title:'Playground',widgets:[widget,...related]})
  const previous=current
  current=widget
  try { load(scene,light) }
  catch(error) { current=previous; throw error }
}

function evaluate(widget,action,resultField) {
  if(pending) return
  pending=true
  el('error').hidden=true
  for(const id of ['run','reset','theme','picker','prev','next']) el(id).disabled=true
  surface.inert=true
  function finish(error,result) {
    clearTimeout(timeout)
    pending=false
    surface.inert=false
    for(const id of ['run','reset','theme','picker','prev','next']) el(id).disabled=false
    try {
      if(error) throw error
      show(result)
    } catch(err) {
      fail(err)
      if(current) show(current)
    }
  }
  try {
    worker ??= new Worker(globalThis.adriaWorkerURL ?? './evaluate.js',{type:'module'})
  } catch(error){finish(error);return}
  worker.onmessage=({data})=>finish(data.error?Error(data.error):null,data.widget)
  worker.onerror=()=>{ worker.terminate();worker=null;finish(Error('Could not load PsychoScript.')) }
  timeout=setTimeout(()=>{
    worker.terminate()
    worker=null
    finish(Error('Script timed out.'))
  },5000)
  worker.postMessage({widget,action,resultField})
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
  const catalog=await fetch('./catalog.json').then(r=>r.json())
  const initial=el('initial')
  function run(){
    let state
    try {
      state=JSON.parse(initial.value)
      if(!state || typeof state!=='object' || Array.isArray(state)) throw Error('Expected a JSON object.')
    } catch(error){
      fail(Error(`Initial JSON: ${error.message}`))
      return
    }
    evaluate({...original,initialState:structuredClone(state),state,program:source.value},'mount')
  }
  const source=createEditor(el('source'),run)
  function restore(){
    source.value=original.program
    initial.value=JSON.stringify(original.initialState ?? original.state ?? {},null,2)
  }
  function select(key){
    if(!Object.hasOwn(catalog,key)) throw Error('Unknown example')
    const {height,widgets}=catalog[key]
    ;[original,...related]=widgets
    surface.style.height=`${height}px`
    surface.style.minWidth=['kanban','table','sheet'].includes(key)?'420px':'270px'
    restore()
    if(load){show(original);run()}
  }
  select(route==='browse'?'button':route)
  const stop=await start({
    ready(setScene){ load=setScene; show(original) },
    update({state,action,resultField,panel,binding}){
      current={...current,state}
      const json=JSON.stringify(state,null,2)
      if(el('state').textContent!==json) el('state').textContent=json
      if(panel) editValue(panel,binding)
      if(action&&!pending) evaluate(current,action,resultField)
    }
  })
  if(route==='browse'){
    const picker=el('picker')
    let group
    for(const [slug,{section,widgets}] of Object.entries(catalog)){
      if(group?.label!==section){
        group=document.createElement('optgroup')
        group.label=section
        picker.append(group)
      }
      group.append(new Option(widgets[0].title,slug))
    }
    picker.value='button'
    picker.onchange=()=>select(picker.value)
    for(const [id,delta] of [['prev',-1],['next',1]]) el(id).onclick=()=>{
      picker.selectedIndex=(picker.selectedIndex+delta+picker.length)%picker.length
      select(picker.value)
    }
    el('browse').hidden=false
  }
  el('reset').onclick=()=>{ restore();run() }
  initial.onkeydown=event=>{
    if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){
      event.preventDefault()
      run()
    }
  }
  el('run').onclick=run
  for(const id of ['script','values']) el(id).onclick=()=>{
    const editing=id==='script'
    el('source').hidden=!editing
    el('format').hidden=!editing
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
init().catch(fail)
