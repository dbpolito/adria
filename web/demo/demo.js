import {start} from './host.js'
import {chooseAttachment} from './attachment.js'

let load,worker,pending=false
// Compile the sandbox while the canvas loads. No app runs until an action.
function startWorker(){
  const instance=new Worker('./evaluate.js',{type:'module'})
  instance.onerror=()=>{ instance.terminate(); worker=null }
  return instance
}
function evaluate(request){
  try { worker??=startWorker() }
  catch { load('=!Could not run the page',false); return }
  pending=true
  const timeout=setTimeout(()=>fail('Page took too long to respond'),10000)
  function finish(reply){
    clearTimeout(timeout)
    pending=false
    // An '=' prefix distinguishes worker replies from full scene loads.
    load('='+reply,false)
  }
  function fail(message){
    worker.terminate()
    worker=null
    finish('!'+message)
  }
  worker.onerror=()=>fail('Could not run the page')
  worker.onmessage=({data})=>finish(data.error ? '!'+data.error : data.reply)
  worker.postMessage({request})
}

try {
  // A failed speculative start must not prevent the workspace from opening.
  try { worker=startWorker() } catch {}
  const response=await fetch('workspace.json')
  if(!response.ok) throw Error('Could not load the examples workspace')
  const workspace=await response.text()
  await start({
    captureScroll:true,
    ready(scene){ load=scene; load(workspace,false) },
    update({request,copySource,corner,groupHandle,panel,light}){
      document.body.classList.toggle('light',!!light)
      if(panel==='attachment') chooseAttachment(name=>load('+'+name,false))
      document.getElementById('surface').style.cursor=corner?'nwse-resize':groupHandle?'grab':''
      document.getElementById('loading')?.remove()
      if(copySource) Promise.resolve().then(()=>navigator.clipboard.writeText(copySource))
        .catch(()=>window.prompt('Copy source',copySource))
      if(request && !pending) evaluate(request)
    }
  })
} catch(error) {
  document.getElementById('loading')?.remove()
  const alert=document.getElementById('error')
  alert.textContent=error.message
  alert.hidden=false
}
